#!/usr/bin/env python3
"""Chrome拡張のリリース用zipを dist/ に作成する。

- 対象は git で追跡されているファイルのみ
- "." で始まるファイル/フォルダ (.claude, .github, .gitignore など) は除外
- 画像は manifest.json が参照するもの (icons / *.default_icon) 以外を除外
- *.md, LICENSE* は除外
- リポジトリ直下の .releaseignore に書いた glob も除外 (任意)

使い方: python .github/scripts/build_zip.py
"""
import fnmatch
import json
import os
import subprocess
import sys
import zipfile
from pathlib import Path, PurePosixPath

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".bmp", ".ico", ".psd"}
ALWAYS_EXCLUDE = ["*.md", "LICENSE*"]


def git(*args: str) -> str:
    return subprocess.run(["git", *args], check=True, capture_output=True, text=True, encoding="utf-8").stdout


def manifest_images(manifest: dict) -> set[str]:
    refs: list[str] = list((manifest.get("icons") or {}).values())
    for key in ("action", "browser_action", "page_action"):
        icon = (manifest.get(key) or {}).get("default_icon")
        if isinstance(icon, str):
            refs.append(icon)
        elif isinstance(icon, dict):
            refs.extend(icon.values())
    return {str(PurePosixPath(r.lstrip("/"))) for r in refs}


def main() -> None:
    root = Path(git("rev-parse", "--show-toplevel").strip())
    os.chdir(root)

    manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8-sig"))
    version = manifest["version"]
    keep_images = manifest_images(manifest)

    patterns = list(ALWAYS_EXCLUDE)
    ignore_file = root / ".releaseignore"
    if ignore_file.exists():
        for line in ignore_file.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#"):
                patterns.append(line.rstrip("/") + ("/*" if line.endswith("/") else ""))

    files = []
    for f in git("-c", "core.quotepath=false", "ls-files", "-z").split("\0"):
        if not f:
            continue
        p = PurePosixPath(f)
        if any(part.startswith(".") for part in p.parts):
            continue
        if p.suffix.lower() in IMAGE_EXTS and f not in keep_images:
            continue
        if any(fnmatch.fnmatch(f, pat) or fnmatch.fnmatch(p.name, pat) for pat in patterns):
            continue
        files.append(f)

    missing = sorted(keep_images - set(files))
    if missing:
        sys.exit(f"manifest.json が参照する画像が見つかりません: {missing}")

    repo = os.environ.get("GITHUB_REPOSITORY", root.name).split("/")[-1]
    out = root / "dist" / f"{repo}-v{version}.zip"
    out.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(files):
            z.write(f, f)

    print(f"Created {out.relative_to(root).as_posix()} ({len(files)} files):")
    for f in sorted(files):
        print(f"  {f}")

    if gh_out := os.environ.get("GITHUB_OUTPUT"):
        with open(gh_out, "a", encoding="utf-8") as fh:
            fh.write(f"version={version}\nzip={out.relative_to(root).as_posix()}\n")


if __name__ == "__main__":
    main()
