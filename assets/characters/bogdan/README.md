# Богдан, кабинет 108

Богдан (`bogdan-108`) сидит через одну парту за Ильёй на той же линии. Между ними сидит Борис. Появляется в холле в 07:04 и при свободном проходе садится до восьми. Его место у парты имеет координаты `tableX=3.25`, `tableZ=15.51`, `side=-1`. Рост игровой модели принят за 1,82 м.

Модель подготовлена из присланного PBR GLB. Клип `Walk_Loop` перенесён на скелет модели с сохранением длины её конечностей. Движения корпуса и головы за партой взяты из `Sitting_Idle_Loop`. Положение кистей, развороты, открывание двери и посадку подгоняет механика кабинета.

Оба клипа взяты из набора [Universal Animation Library Standard от Quaternius](https://quaternius.com/packs/universalanimationlibrary.html) под лицензией [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Скачанный архив совпал по SHA-256 с [манифестом архива Ludots](https://raw.githubusercontent.com/MightyBubble/Ludots-Assets/main/manifest.animations.json). В `motion.json` сохранены только данные двух использованных клипов. Для повторной подготовки положите присланный `base_basic_pbr.glb` в `source/original.glb`, экспорт `Unreal-Godot/UAL1_Standard_RM.glb` из набора Quaternius в `source/UAL1_Standard_RM.glb` и запустите `npm run prepare:bogdan`.
