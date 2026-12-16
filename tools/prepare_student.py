import argparse
import re
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
MAIN = ROOT / "main"
SOURCES = """
Start-Speaking.cmd index.html index_1.html index_1.css home.html home.css home.js
auth.js auth-server.mjs login-captcha.mjs digit-audio.mjs
speaking-ai.mjs speaking-gemini.mjs speaking-prompts.mjs speaking-server.mjs speaking-transcription.mjs
campus.html campus.css campus.js credits.html credits.css
terms.html terms.css terms.js
units/exercises.js units/exercises_style.css
assets/account.js assets/illustrations.js assets/brand-motion.js assets/practice-navigation.css
assets/study-activity.js assets/study-calendar.css assets/study-calendar.js assets/study-textbook.js
assets/stackphrase.svg assets/coding-desk.svg assets/hello-terminal.svg assets/fonts/fonts.css
Semi_education/translation.js
Semi_education/reading/reading-lessons.js Semi_education/reading/campus-lessons.js
Semi_education/speaking/speaking-feedback.js Semi_education/speaking/speaking-scenarios.js
Semi_education/listening/listening-lessons.js Semi_education/listening/read-aloud.js
Semi_education/writing/writing-review.mjs Semi_education/writing/writing-tasks.js
Semi_education/vocabulary/vocabulary-catalog.js Semi_education/vocabulary/vocabulary-decks.js
Semi_education/vocabulary/vocabulary-cards.js
""".split()
SOURCES += [
    f"Semi_education/{skill}/{skill}.{ext}"
    for skill in ("vocabulary", "speaking", "listening", "writing", "reading")
    for ext in ("html", "css", "js")
]
FONTS = {
    "roboto-condensed": "LICENSE.txt cyrillic cyrillic-ext greek greek-ext latin latin-ext vietnamese",
    "source-sans-3": "LICENSE.md upright italic",
    "source-serif-4": "LICENSE.md roman italic",
}
FONT_BUNDLE_SHA256 = {
    "roboto-condensed": "47a47d30531d10375c1fa0df20ba57e9dea2a0dea0886671b53d67ea1198ff7a",
    "source-sans-3": "682fe133b5d95f200075d9d29890cd507f7aa3328dbbb2ee9f5dea44d0925e84",
    "source-serif-4": "589d64ab7e9785aad71d371aa3c8e3f392838a8446b1d8612980be301e686fba",
}


def source_bytes(name):
    path = (MAIN / name).resolve(strict=True)
    if path != MAIN / name or not path.is_relative_to(MAIN):
        raise ValueError(f"Проверь путь файла {name}")
    return path.read_bytes()


def change_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Изменилась структура страницы. Проверь фрагмент {old!r}")
    return text.replace(old, new, 1)


def student_copy(name):
    text = source_bytes(name).decode("utf-8-sig").replace("\r\n", "\n")
    if name == "index.html":
        text = change_once(text, 'href="units/unit1_part_1.html"', 'href="campus.html"')
        text = change_once(text, "Содержание учебника", "Английский для IT")
    elif name == "credits.html":
        start = text.index('    <section id="book">')
        end = text.index("    </section>", start) + len("    </section>\n")
        text = text[:start] + text[end:]
        text = "\n".join(line for line in text.split("\n") if "ai.google.dev/gemini-api" not in line)
    elif name == "speaking-server.mjs":
        text = change_once(text, 'process.env.STACKPHRASE_AUDIENCE !== "adults-only"', "true")
        text = change_once(text, 'Location: "/units/unit1_part_1.html"', 'Location: "/campus.html"')
        start = text.index('  if (path.startsWith("/units/")')
        end = text.index("  if (!tools.length)", start)
        text = text[:start] + text[end:]
    elif name == "assets/study-activity.js":
        text = change_once(text, "Учебник и практикум", "Практикум")
    if re.search(r"AIza[\w-]{28,}|-----BEGIN [\w ]*PRIVATE KEY|\.docx\b|auth-audio/|\.wav\b.{0,10}\bpreload|[A-Z]:[\\/]Users[\\/]", text, re.I):
        raise ValueError(f"Проверь содержимое {name} перед упаковкой")
    if name.endswith(".html") and re.search(r"units/unit\d+|\.wav\b|English for IT students", text, re.I):
        raise ValueError(f"Осталась ссылка на отдельный материал в {name}")
    if name.endswith(".cmd"):
        text = text.replace("\n", "\r\n")
    return text.encode("utf-8")


def build(destination):
    if destination.is_relative_to(ROOT):
        raise ValueError("Выбери новую папку за пределами репозитория.")
    if destination.exists():
        raise FileExistsError("Выбери новую папку. Предыдущий комплект сохранён.")
    sources = {name: student_copy(name) for name in sorted(SOURCES)}
    files = dict(sources)
    for folder, names in FONTS.items():
        digest = sha256()
        filenames = [token if "." in token else token + ".woff2" for token in names.split()]
        for filename in sorted(filenames, key=str.lower):
            path = f"assets/fonts/{folder}/{filename}"
            data = source_bytes(path)
            files[path] = data if filename.endswith(".woff2") else data.replace(b"\r\n", b"\n")
            digest.update(files[path])
        if digest.hexdigest() != FONT_BUNDLE_SHA256[folder]:
            raise ValueError(f"Изменился шрифт или лицензия {folder}. Проверь права до сборки.")
    manifest = "".join(f"{sha256(data).hexdigest()}  {name}\n" for name, data in sorted(files.items()))
    listing = ["StackPhrase\nИсходный текст учебной версии\n"]
    for name, data in sources.items():
        listing.append(f"\n===== {name} =====\n{data.decode('utf-8')}\n")
    destination.mkdir(parents=True)
    archive = destination / "StackPhrase-student.zip"
    with ZipFile(archive, "x") as package:
        for name, data in sorted(files.items()):
            info = ZipInfo("StackPhrase/" + name)
            package.writestr(info, data, compress_type=ZIP_DEFLATED)
    with ZipFile(archive) as package:
        if package.testzip() or len(package.namelist()) != len(files):
            raise ValueError("Архив не прошёл проверку")
    (destination / "StackPhrase-source.txt").write_bytes("".join(listing).encode("utf-8-sig"))
    (destination / "SHA256SUMS.txt").write_bytes(manifest.encode("utf-8"))
    print(f"Исходных файлов {len(sources)}, всего файлов в архиве {len(files)}.")
    print("SHA-256 ZIP", sha256(archive.read_bytes()).hexdigest())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Собрать отдельную учебную версию StackPhrase")
    parser.add_argument("folder", type=Path, help="Новая папка вне проекта")
    build(parser.parse_args().folder.resolve())
