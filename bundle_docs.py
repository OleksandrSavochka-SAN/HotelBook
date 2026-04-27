import os

# Настройки
OUTPUT_FILE = "FULL_PROJECT_CONTEXT_STAGE_6.md"
# Список папок и файлов, которые нужно игнорировать (чтобы не раздувать файл)
IGNORE_DIRS = {'.git', 'node_modules', 'dist', 'build', 'prisma/migrations', '.venv', 'clojure-service', 'docs'}
IGNORE_FILES = {'package-lock.json', 'yarn.lock', '.DS_Store', 'FULL_PROJECT_CONTEXT.md', 'FULL_PROJECT_CONTEXT_2.md', 'FULL_PROJECT_CONTEXT_3.md', 'FULL_PROJECT_CONTEXT_4.md', 'FULL_PROJECT_CONTEXT_5.md','bundle_docs.py'}
# Расширения файлов, которые мы хотим прочитать
ALLOWED_EXTENSIONS = {'.ts', '.tsx', '.js', '.jsx', '.json', '.prisma', '.sql', '.env', '.md', '.http'}

def generate_context():
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        f.write("# Project Context: HotelBook\n\n")
        
        # 1. Сначала записываем дерево файлов
        f.write("## 1. Project Structure\n```text\n")
        for root, dirs, files in os.walk('.'):
            dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]
            level = root.replace('.', '').count(os.sep)
            indent = ' ' * 4 * level
            f.write(f"{indent}{os.path.basename(root)}/\n")
            sub_indent = ' ' * 4 * (level + 1)
            for file in files:
                if file not in IGNORE_FILES:
                    f.write(f"{sub_indent}{file}\n")
        f.write("```\n\n")

        # 2. Теперь записываем содержимое файлов
        f.write("## 2. File Contents\n\n")
        for root, dirs, files in os.walk('.'):
            dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]
            for file in files:
                if file in IGNORE_FILES: continue
                
                ext = os.path.splitext(file)[1]
                if ext in ALLOWED_EXTENSIONS:
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, '.')
                    
                    f.write(f"### File: {relative_path}\n")
                    # Определяем язык для подсветки синтаксиса в Markdown
                    lang = ext.replace('.', '')
                    if lang == 'tsx' or lang == 'ts': lang = 'typescript'
                    
                    f.write(f"```{lang}\n")
                    try:
                        with open(file_path, 'r', encoding='utf-8') as content_file:
                            f.write(content_file.read())
                    except Exception as e:
                        f.write(f"// Error reading file: {e}")
                    f.write("\n```\n\n---\n\n")

    print(f"Готово! Файл {OUTPUT_FILE} создан.")

if __name__ == "__main__":
    generate_context()