# Любовь и Полина

В игре используются готовые `lyubov.json` и `polina.json`. Каждый файл содержит геометрию, скелет, веса, текстуры WebP и данные для анимации век. Походка и работа с дверью используют общую систему колледжа. Маршрут задаёт `buildStaff110Routine` в [elena-runtime.js](../elena/elena-runtime.js). В [routines.js](routines.js) находятся расписание, движения за столом и тетрадь.

Для повторного импорта распакуйте исходные архивы в две папки в одном каталоге.

| Папка | Исходный архив | Преподавательница |
| --- | --- | --- |
| `lyubov/` | `69538c87-2ec8-45d1-8a17-18cfde22eb2b.zip` | Любовь, математика |
| `polina/` | `2baa2f41-ceb4-4c8c-ab38-e86182013a49.zip` | Полина, английский язык |

В каждой папке должны лежать `base.obj` и карты `texture_diffuse.png`, `texture_normal.png`, `texture_roughness.png` и `texture_metallic.png`. Запускайте команды из корня проекта. Замените `../teachers` на путь к общему каталогу.

```sh
node scripts/prepare-subject-teachers.mjs ../teachers
node scripts/sync-subject-teachers.mjs
node .preview/check-elena.cjs
node .preview/check-day-one.cjs
```

При изменении общей траектории также выполните `node scripts/sync-elena.mjs`. Для правок только в `routines.js` достаточно синхронизации двух преподавательниц без повторного импорта.
