# Fieldhouse

**Design rules:** see [DESIGN.md](DESIGN.md) for colors, fonts, buttons and badges. AI assistants are pointed there by [AGENTS.md](AGENTS.md).

**Court camera.** See the [Raspberry Pi operator guide](docs/court-device.md) for installation, calibration, live scoring and comparison mode. The [browser test panel](docs/camera-feed.md) is available separately for demos.

A prototype for running sports competitions in two modes:

- **Tournaments**, for tournament directors running weekend events. Coaches register and pay for whole teams, fans buy tickets in the browser, and staff check them in at the door.
- **Intramural leagues**, for campus rec and season-long leagues. Players sign up individually, build their own teams, sign waivers and check in before games.

Sign in as the organizer to switch between tournament and intramural modes from the account menu at the top right.

**Finding your way.** Everyone gets the same places in the same order: **Home**, **Games**, **Tournaments** (or **Leagues**) and **Quick play**. League players also have **My team**. Home shows the game that matters most right now, what comes next and the latest results. Games lists everything, and a game opens inside it. Staff, Settings and Player history are in the account menu.

Both modes share scheduling, brackets, game sheets and standings. The basketball scorekeeper records shots, assists and rebounds by jersey number. Automated shot tracking is planned.

## Dual-camera enclosure

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/hardware/enclosure.jpg">
  <img src="docs/hardware/enclosure.webp" width="960" alt="The Fieldhouse dual-camera enclosure rotates and opens to show the two angled cameras, Raspberry Pi 5 and rear cover.">
</picture>

To rotate the full-color model and separate the parts, open [camera.html](docs/hardware/camera.html), select **Download raw file**, then open the saved file in a browser.

<details>
<summary>Inspect the enclosure, electronics and rear cover</summary>

![Two fisheye lenses and the underside USB-C port](docs/hardware/enclosure.jpg)
![Separated enclosure with the Pi 5, camera modules and port](docs/hardware/interior.jpg)
![Rear fan grille and cable guides](docs/hardware/rear.jpg)

</details>

<details>
<summary>Rotate the monochrome model on GitHub</summary>

Drag to rotate. Scroll to zoom.

```stl
solid Fieldhouse
facet normal 0.981 -0.195 -0.002
outer loop
vertex 105.6 -57.8 -1.1
vertex 121.6 22.3 28
vertex 111.1 -30.6 52.2
endloop
endfacet
facet normal 0.981 -0.195 -0.004
outer loop
vertex 110.7 -31.3 -43.5
vertex 121.6 22.3 28
vertex 105.6 -57.8 -1.1
endloop
endfacet
facet normal 0.981 -0.195 -0.003
outer loop
vertex 113.3 -18.1 -51.2
vertex 121.6 22.3 28
vertex 110.7 -31.3 -43.5
endloop
endfacet
facet normal 0.979 -0.119 0.165
outer loop
vertex 121.6 22.3 28
vertex 110.5 -28.9 57
vertex 111.1 -30.6 52.2
endloop
endfacet
facet normal 0.921 0.02 0.389
outer loop
vertex 121.6 22.3 28
vertex 108.8 -26.4 60.9
vertex 110.5 -28.9 57
endloop
endfacet
facet normal 0.926 0.011 0.377
outer loop
vertex 119.4 25.6 33.3
vertex 108.8 -26.4 60.9
vertex 121.6 22.3 28
endloop
endfacet
facet normal 0.746 0.185 0.639
outer loop
vertex 116.3 27.9 36.4
vertex 105.6 -24.2 64
vertex 108.8 -26.4 60.9
endloop
endfacet
facet normal 0.534 0.307 0.787
outer loop
vertex 116.3 27.9 36.4
vertex 101.5 -22.2 66
vertex 105.6 -24.2 64
endloop
endfacet
facet normal 0.759 0.178 0.627
outer loop
vertex 116.3 27.9 36.4
vertex 108.8 -26.4 60.9
vertex 119.4 25.6 33.3
endloop
endfacet
facet normal 0.533 0.308 0.788
outer loop
vertex 112.1 29.8 38.5
vertex 101.5 -22.2 66
vertex 116.3 27.9 36.4
endloop
endfacet
facet normal 0.263 0.41 0.873
outer loop
vertex 107.3 31.1 39.2
vertex 96.9 -20.1 66.4
vertex 101.5 -22.2 66
endloop
endfacet
facet normal 0.24 0.415 0.877
outer loop
vertex 107.3 31.1 39.2
vertex 101.5 -22.2 66
vertex 112.1 29.8 38.5
endloop
endfacet
facet normal 0.928 -0.363 0.089
outer loop
vertex 110.7 -31.5 52.7
vertex 105.6 -57.8 -1.1
vertex 111.1 -30.6 52.2
endloop
endfacet
facet normal 0.914 -0.392 0.105
outer loop
vertex 110.7 -31.5 52.7
vertex 105.2 -58.6 -0.6
vertex 105.6 -57.8 -1.1
endloop
endfacet
facet normal 0.579 -0.749 0.323
outer loop
vertex 109.7 -32 53.1
vertex 104.2 -59.2 -0.2
vertex 105.2 -58.6 -0.6
endloop
endfacet
facet normal 0.526 -0.779 0.342
outer loop
vertex 109.7 -32 53.1
vertex 105.2 -58.6 -0.6
vertex 110.7 -31.5 52.7
endloop
endfacet
facet normal 0.081 -0.891 0.447
outer loop
vertex 108.6 -32 53.2
vertex 103.1 -59.2 0
vertex 104.2 -59.2 -0.2
endloop
endfacet
facet normal 0.041 -0.892 0.451
outer loop
vertex 108.6 -32 53.2
vertex 104.2 -59.2 -0.2
vertex 109.7 -32 53.1
endloop
endfacet
facet normal 0.175 0.867 -0.467
outer loop
vertex 101.8 -21.1 -61.3
vertex 110.2 -20 -56.1
vertex 106.4 -20.9 -59.2
endloop
endfacet
facet normal 0.173 0.87 -0.463
outer loop
vertex 96.9 -20.5 -62
vertex 110.2 -20 -56.1
vertex 101.8 -21.1 -61.3
endloop
endfacet
facet normal 0.164 0.88 -0.445
outer loop
vertex 113.3 -18.1 -51.2
vertex 110.2 -20 -56.1
vertex 96.9 -20.5 -62
endloop
endfacet
facet normal 0.177 0.867 -0.466
outer loop
vertex 116.3 27.9 36.4
vertex 119.4 25.6 33.3
vertex 121.6 22.3 28
endloop
endfacet
facet normal 0.174 0.87 -0.462
outer loop
vertex 107.3 31.1 39.2
vertex 121.6 22.3 28
vertex 113.3 -18.1 -51.2
endloop
endfacet
facet normal 0.172 0.877 -0.449
outer loop
vertex 107.3 31.1 39.2
vertex 112.1 29.8 38.5
vertex 116.3 27.9 36.4
endloop
endfacet
facet normal 0.177 0.869 -0.461
outer loop
vertex 107.3 31.1 39.2
vertex 113.3 -18.1 -51.2
vertex 96.9 -20.5 -62
endloop
endfacet
facet normal 0.159 0.865 -0.476
outer loop
vertex 107.3 31.1 39.2
vertex 116.3 27.9 36.4
vertex 121.6 22.3 28
endloop
endfacet
facet normal 0.169 0.872 -0.459
outer loop
vertex -106.1 22.1 -59.2
vertex -97.2 18.9 -62
vertex -102 20.2 -61.3
endloop
endfacet
facet normal 0.159 0.864 -0.477
outer loop
vertex -111.4 27.6 -51
vertex -106.1 22.1 -59.2
vertex -109.3 24.4 -56.1
endloop
endfacet
facet normal 0.161 0.865 -0.476
outer loop
vertex -111.4 27.6 -51
vertex -97.2 18.9 -62
vertex -106.1 22.1 -59.2
endloop
endfacet
facet normal 0.176 0.869 -0.462
outer loop
vertex -86.7 70.5 39.2
vertex 96.9 -20.5 -62
vertex -97.2 18.9 -62
endloop
endfacet
facet normal 0.177 0.869 -0.461
outer loop
vertex -86.7 70.5 39.2
vertex 107.3 31.1 39.2
vertex 96.9 -20.5 -62
endloop
endfacet
facet normal 0.175 0.87 -0.462
outer loop
vertex -103.3 67.9 28
vertex -86.7 70.5 39.2
vertex -97.2 18.9 -62
endloop
endfacet
facet normal 0.175 0.87 -0.462
outer loop
vertex -103.3 67.9 28
vertex -97.2 18.9 -62
vertex -111.4 27.6 -51
endloop
endfacet
facet normal 0.179 0.864 -0.47
outer loop
vertex -96.2 71 36.4
vertex -103.3 67.9 28
vertex -100 70.1 33.3
endloop
endfacet
facet normal 0.168 0.896 -0.412
outer loop
vertex -96.2 71 36.4
vertex -91.6 71.1 38.5
vertex -86.7 70.5 39.2
endloop
endfacet
facet normal 0.185 0.861 -0.474
outer loop
vertex -96.2 71 36.4
vertex -86.7 70.5 39.2
vertex -103.3 67.9 28
endloop
endfacet
facet normal 0.918 -0.378 -0.121
outer loop
vertex 110.2 -34.6 -38.9
vertex 105.6 -57.8 -1.1
vertex 105.3 -58.4 -1.5
endloop
endfacet
facet normal 0.973 0.122 0.193
outer loop
vertex 110.2 -34.6 -38.9
vertex 110.7 -31.3 -43.5
vertex 105.6 -57.8 -1.1
endloop
endfacet
facet normal 0.721 -0.623 -0.302
outer loop
vertex 109.6 -35.1 -39.3
vertex 105.3 -58.4 -1.5
vertex 104.7 -58.9 -1.9
endloop
endfacet
facet normal 0.721 -0.623 -0.302
outer loop
vertex 109.6 -35.1 -39.3
vertex 110.2 -34.6 -38.9
vertex 105.3 -58.4 -1.5
endloop
endfacet
facet normal 0.153 -0.845 -0.512
outer loop
vertex 108.8 -35.3 -39.6
vertex 104.7 -58.9 -1.9
vertex 104.5 -59.3 -1.3
endloop
endfacet
facet normal 0.374 -0.804 -0.462
outer loop
vertex 108.8 -35.3 -39.6
vertex 109.6 -35.1 -39.3
vertex 104.7 -58.9 -1.9
endloop
endfacet
facet normal 0.851 -0.38 -0.364
outer loop
vertex 108.8 -27.8 -51.6
vertex 113.3 -18.1 -51.2
vertex 110.7 -31.3 -43.5
endloop
endfacet
facet normal 0.842 -0.375 -0.388
outer loop
vertex 110.2 -20 -56.1
vertex 113.3 -18.1 -51.2
vertex 108.8 -27.8 -51.6
endloop
endfacet
facet normal 0.676 -0.456 -0.579
outer loop
vertex 107 -26.4 -54.8
vertex 110.2 -20 -56.1
vertex 108.8 -27.8 -51.6
endloop
endfacet
facet normal 0.502 -0.506 -0.701
outer loop
vertex 106.4 -20.9 -59.2
vertex 107 -26.4 -54.8
vertex 103.4 -25.4 -58.1
endloop
endfacet
facet normal 0.627 -0.444 -0.64
outer loop
vertex 106.4 -20.9 -59.2
vertex 110.2 -20 -56.1
vertex 107 -26.4 -54.8
endloop
endfacet
facet normal 0.386 -0.454 -0.803
outer loop
vertex 101.8 -21.1 -61.3
vertex 106.4 -20.9 -59.2
vertex 103.4 -25.4 -58.1
endloop
endfacet
facet normal 0.238 -0.521 -0.82
outer loop
vertex 99.2 -25.9 -59
vertex 101.8 -21.1 -61.3
vertex 103.4 -25.4 -58.1
endloop
endfacet
facet normal 0.018 -0.48 -0.877
outer loop
vertex 96.9 -20.5 -62
vertex 99.2 -25.9 -59
vertex 95.7 -26.4 -58.8
endloop
endfacet
facet normal 0.07 -0.462 -0.884
outer loop
vertex 96.9 -20.5 -62
vertex 101.8 -21.1 -61.3
vertex 99.2 -25.9 -59
endloop
endfacet
facet normal 0.187 0.227 0.956
outer loop
vertex 96.7 -21.2 66.7
vertex 101.5 -22.2 66
vertex 96.9 -20.1 66.4
endloop
endfacet
facet normal 0.931 -0.292 0.22
outer loop
vertex 110.5 -28.9 57
vertex 110.7 -31.5 52.7
vertex 111.1 -30.6 52.2
endloop
endfacet
facet normal 0.537 -0.712 0.453
outer loop
vertex 109 -29.6 57.7
vertex 109.7 -32 53.1
vertex 110.7 -31.5 52.7
endloop
endfacet
facet normal 0.042 -0.883 0.467
outer loop
vertex 109 -29.6 57.7
vertex 108.6 -32 53.2
vertex 109.7 -32 53.1
endloop
endfacet
facet normal 0.542 -0.708 0.453
outer loop
vertex 109 -29.6 57.7
vertex 110.7 -31.5 52.7
vertex 110.5 -28.9 57
endloop
endfacet
facet normal 0.444 -0.654 0.613
outer loop
vertex 106.6 -26.3 62.6
vertex 110.5 -28.9 57
vertex 108.8 -26.4 60.9
endloop
endfacet
facet normal 0.55 -0.543 0.635
outer loop
vertex 106.6 -26.3 62.6
vertex 109 -29.6 57.7
vertex 110.5 -28.9 57
endloop
endfacet
facet normal -0.106 -0.848 0.519
outer loop
vertex 106.6 -26.3 62.6
vertex 101.1 -23.9 65.4
vertex 109 -29.6 57.7
endloop
endfacet
facet normal 0.587 -0.236 0.774
outer loop
vertex 106.6 -26.3 62.6
vertex 108.8 -26.4 60.9
vertex 105.6 -24.2 64
endloop
endfacet
facet normal 0.181 -0.484 0.856
outer loop
vertex 101.5 -22.2 66
vertex 106.6 -26.3 62.6
vertex 105.6 -24.2 64
endloop
endfacet
facet normal 0.061 -0.351 0.934
outer loop
vertex 101.1 -23.9 65.4
vertex 96.7 -21.2 66.7
vertex 96.5 -22.3 66.3
endloop
endfacet
facet normal -0.1 -0.691 0.716
outer loop
vertex 101.1 -23.9 65.4
vertex 96.5 -22.3 66.3
vertex 96.3 -23.1 65.5
endloop
endfacet
facet normal 0.284 -0.378 0.881
outer loop
vertex 101.1 -23.9 65.4
vertex 106.6 -26.3 62.6
vertex 101.5 -22.2 66
endloop
endfacet
facet normal 0.065 -0.346 0.936
outer loop
vertex 101.1 -23.9 65.4
vertex 101.5 -22.2 66
vertex 96.7 -21.2 66.7
endloop
endfacet
facet normal 0.093 0.454 0.886
outer loop
vertex 85.7 1.9 56.3
vertex 84.4 0.8 57
vertex 96.9 -20.1 66.4
endloop
endfacet
facet normal 0.132 0.446 0.885
outer loop
vertex 86.9 7.9 53.1
vertex 85 3.3 55.7
vertex 85.7 1.9 56.3
endloop
endfacet
facet normal 0.093 0.454 0.886
outer loop
vertex 86.9 7.9 53.1
vertex 85.7 1.9 56.3
vertex 96.9 -20.1 66.4
endloop
endfacet
facet normal 0.135 0.445 0.885
outer loop
vertex 86.9 7.9 53.1
vertex 85.6 6.9 53.8
vertex 85 3.3 55.7
endloop
endfacet
facet normal 0.078 0.451 0.889
outer loop
vertex 88.1 14 49.9
vertex 86.2 9.4 52.4
vertex 86.9 7.9 53.1
endloop
endfacet
facet normal 0.122 0.434 0.892
outer loop
vertex 88.1 14 49.9
vertex 86.9 12.9 50.6
vertex 86.2 9.4 52.4
endloop
endfacet
facet normal 0.084 0.462 0.883
outer loop
vertex 89.4 20.1 46.6
vertex 88.1 19 47.3
vertex 87.4 15.5 49.2
endloop
endfacet
facet normal 0.097 0.458 0.884
outer loop
vertex 89.4 20.1 46.6
vertex 87.4 15.5 49.2
vertex 88.1 14 49.9
endloop
endfacet
facet normal 0.082 0.461 0.884
outer loop
vertex 107.3 31.1 39.2
vertex 89.4 20.1 46.6
vertex 88.1 14 49.9
endloop
endfacet
facet normal 0.089 0.453 0.887
outer loop
vertex 107.3 31.1 39.2
vertex 86.9 7.9 53.1
vertex 96.9 -20.1 66.4
endloop
endfacet
facet normal 0.097 0.447 0.889
outer loop
vertex 107.3 31.1 39.2
vertex 88.1 14 49.9
vertex 86.9 7.9 53.1
endloop
endfacet
facet normal 0.117 0.416 0.902
outer loop
vertex 88.7 21.6 46
vertex 89.4 20.1 46.6
vertex 107.3 31.1 39.2
endloop
endfacet
facet normal 0.092 0.454 0.886
outer loop
vertex 59.7 5.8 57
vertex 96.9 -20.1 66.4
vertex 84.4 0.8 57
endloop
endfacet
facet normal 0.095 0.46 0.883
outer loop
vertex 61 11.9 53.8
vertex 60.3 8.4 55.7
vertex 85 3.3 55.7
endloop
endfacet
facet normal 0.092 0.453 0.887
outer loop
vertex 61 11.9 53.8
vertex 85 3.3 55.7
vertex 85.6 6.9 53.8
endloop
endfacet
facet normal 0.011 0.469 0.883
outer loop
vertex 60.3 13.3 53.1
vertex 59 7.3 56.3
vertex 60.3 8.4 55.7
endloop
endfacet
facet normal 0.054 0.468 0.882
outer loop
vertex 60.3 13.3 53.1
vertex 60.3 8.4 55.7
vertex 61 11.9 53.8
endloop
endfacet
facet normal 0.089 0.441 0.893
outer loop
vertex 61.5 14.4 52.4
vertex 86.2 9.4 52.4
vertex 86.9 12.9 50.6
endloop
endfacet
facet normal 0.091 0.456 0.885
outer loop
vertex 50.7 7.8 56.9
vertex 59.7 5.8 57
vertex 59 7.3 56.3
endloop
endfacet
facet normal 0.091 0.452 0.887
outer loop
vertex 50.7 7.8 56.9
vertex 96.9 -20.1 66.4
vertex 59.7 5.8 57
endloop
endfacet
facet normal 0.091 0.435 0.896
outer loop
vertex 51 10 55.8
vertex 50.7 7.8 56.9
vertex 59 7.3 56.3
endloop
endfacet
facet normal 0.09 0.451 0.888
outer loop
vertex 62.2 18 50.5
vertex 61.5 14.4 52.4
vertex 86.9 12.9 50.6
endloop
endfacet
facet normal 0.108 0.448 0.888
outer loop
vertex 62.2 18 50.5
vertex 60.3 13.3 53.1
vertex 61.5 14.4 52.4
endloop
endfacet
facet normal 0.122 0.442 0.889
outer loop
vertex 61.5 19.4 49.9
vertex 60.3 13.3 53.1
vertex 62.2 18 50.5
endloop
endfacet
facet normal 0.094 0.46 0.883
outer loop
vertex 62.8 20.5 49.2
vertex 87.4 15.5 49.2
vertex 88.1 19 47.3
endloop
endfacet
facet normal 0.098 0.455 0.885
outer loop
vertex 52.6 14.9 53.1
vertex 51 10 55.8
vertex 59 7.3 56.3
endloop
endfacet
facet normal 0.088 0.458 0.884
outer loop
vertex 52.6 14.9 53.1
vertex 51.3 13.8 53.8
vertex 51 10 55.8
endloop
endfacet
facet normal 0.094 0.453 0.887
outer loop
vertex 52.6 14.9 53.1
vertex 59 7.3 56.3
vertex 60.3 13.3 53.1
endloop
endfacet
facet normal 0.093 0.452 0.887
outer loop
vertex 63.4 24.1 47.3
vertex 62.8 20.5 49.2
vertex 88.1 19 47.3
endloop
endfacet
facet normal 0.086 0.461 0.883
outer loop
vertex 62.7 25.5 46.6
vertex 61.5 19.4 49.9
vertex 62.8 20.5 49.2
endloop
endfacet
facet normal 0.037 0.462 0.886
outer loop
vertex 62.7 25.5 46.6
vertex 62.8 20.5 49.2
vertex 63.4 24.1 47.3
endloop
endfacet
facet normal 0.031 0.459 0.888
outer loop
vertex 53.8 21 49.9
vertex 51.9 16.3 52.4
vertex 52.6 14.9 53.1
endloop
endfacet
facet normal 0.093 0.448 0.889
outer loop
vertex 53.8 21 49.9
vertex 60.3 13.3 53.1
vertex 61.5 19.4 49.9
endloop
endfacet
facet normal 0.136 0.422 0.896
outer loop
vertex 53.8 21 49.9
vertex 52.6 19.9 50.6
vertex 51.9 16.3 52.4
endloop
endfacet
facet normal 0.093 0.448 0.889
outer loop
vertex 53.8 21 49.9
vertex 52.6 14.9 53.1
vertex 60.3 13.3 53.1
endloop
endfacet
facet normal 0.098 0.45 0.888
outer loop
vertex 55.1 27.1 46.6
vertex 53.8 26 47.3
vertex 53.1 22.4 49.2
endloop
endfacet
facet normal 0.051 0.467 0.883
outer loop
vertex 55.1 27.1 46.6
vertex 53.1 22.4 49.2
vertex 53.8 21 49.9
endloop
endfacet
facet normal 0.097 0.459 0.883
outer loop
vertex 55.1 27.1 46.6
vertex 61.5 19.4 49.9
vertex 62.7 25.5 46.6
endloop
endfacet
facet normal 0.095 0.458 0.884
outer loop
vertex 55.1 27.1 46.6
vertex 53.8 21 49.9
vertex 61.5 19.4 49.9
endloop
endfacet
facet normal 0.088 0.452 0.887
outer loop
vertex 66.2 35 41.5
vertex 63.9 32.7 42.9
vertex 64 26.6 46
endloop
endfacet
facet normal 0.091 0.452 0.888
outer loop
vertex 66.2 35 41.5
vertex 64 26.6 46
vertex 88.7 21.6 46
endloop
endfacet
facet normal 0.093 0.443 0.892
outer loop
vertex 63.9 32.7 42.9
vertex 55.1 27.1 46.6
vertex 62.7 25.5 46.6
endloop
endfacet
facet normal 0.028 0.453 0.891
outer loop
vertex 63.9 32.7 42.9
vertex 62.7 25.5 46.6
vertex 64 26.6 46
endloop
endfacet
facet normal 0.1 0.434 0.895
outer loop
vertex 54.4 28.5 46
vertex 55.1 27.1 46.6
vertex 63.9 32.7 42.9
endloop
endfacet
facet normal 0.094 0.456 0.885
outer loop
vertex 25.4 12.8 57
vertex 96.9 -20.1 66.4
vertex 50.7 7.8 56.9
endloop
endfacet
facet normal 0.093 0.453 0.887
outer loop
vertex 66.2 35 41.5
vertex 88.7 21.6 46
vertex 107.3 31.1 39.2
endloop
endfacet
facet normal 0.094 0.477 0.874
outer loop
vertex 65 37.8 40.1
vertex 66.2 35 41.5
vertex 107.3 31.1 39.2
endloop
endfacet
facet normal 0.088 0.455 0.886
outer loop
vertex 53.5 34.9 42.8
vertex 54.4 28.5 46
vertex 63.9 32.7 42.9
endloop
endfacet
facet normal 0.092 0.453 0.887
outer loop
vertex 26.6 18.9 53.8
vertex 26 15.3 55.7
vertex 51 10 55.8
endloop
endfacet
facet normal 0.095 0.458 0.884
outer loop
vertex 26.6 18.9 53.8
vertex 51 10 55.8
vertex 51.3 13.8 53.8
endloop
endfacet
facet normal 0.067 0.453 0.889
outer loop
vertex 26 20.4 53.1
vertex 24.8 14.3 56.3
vertex 26 15.3 55.7
endloop
endfacet
facet normal 0.096 0.452 0.887
outer loop
vertex 26 20.4 53.1
vertex 26 15.3 55.7
vertex 26.6 18.9 53.8
endloop
endfacet
facet normal 0.089 0.432 0.898
outer loop
vertex 27.2 21.4 52.4
vertex 51.9 16.3 52.4
vertex 52.6 19.9 50.6
endloop
endfacet
facet normal 0.093 0.451 0.887
outer loop
vertex 16.2 14.7 57
vertex 25.4 12.8 57
vertex 24.8 14.3 56.3
endloop
endfacet
facet normal 0.095 0.458 0.884
outer loop
vertex 16.2 14.7 57
vertex 96.9 -20.1 66.4
vertex 25.4 12.8 57
endloop
endfacet
facet normal 0.093 0.454 0.886
outer loop
vertex 16.9 16.9 55.8
vertex 16.2 14.7 57
vertex 24.8 14.3 56.3
endloop
endfacet
facet normal 0.09 0.453 0.887
outer loop
vertex 27.8 25 50.5
vertex 27.2 21.4 52.4
vertex 52.6 19.9 50.6
endloop
endfacet
facet normal 0.167 0.438 0.883
outer loop
vertex 27.3 26.4 49.9
vertex 27.2 21.4 52.4
vertex 27.8 25 50.5
endloop
endfacet
facet normal 0.15 0.44 0.885
outer loop
vertex 27.3 26.4 49.9
vertex 26 20.4 53.1
vertex 27.2 21.4 52.4
endloop
endfacet
facet normal 0.093 0.451 0.888
outer loop
vertex 28.4 27.5 49.2
vertex 53.1 22.4 49.2
vertex 53.8 26 47.3
endloop
endfacet
facet normal 0.091 0.448 0.889
outer loop
vertex 18.2 21.8 53.2
vertex 16.9 16.9 55.8
vertex 24.8 14.3 56.3
endloop
endfacet
facet normal 0.066 0.454 0.889
outer loop
vertex 18.2 21.8 53.2
vertex 17 20.8 53.8
vertex 16.9 16.9 55.8
endloop
endfacet
facet normal 0.092 0.448 0.889
outer loop
vertex 18.2 21.8 53.2
vertex 24.8 14.3 56.3
vertex 26 20.4 53.1
endloop
endfacet
facet normal 0.093 0.451 0.888
outer loop
vertex 29.1 31.1 47.3
vertex 28.4 27.5 49.2
vertex 53.8 26 47.3
endloop
endfacet
facet normal 0.04 0.46 0.887
outer loop
vertex 28.5 32.5 46.6
vertex 28.4 27.5 49.2
vertex 29.1 31.1 47.3
endloop
endfacet
facet normal 0.105 0.457 0.883
outer loop
vertex 28.5 32.5 46.6
vertex 27.3 26.4 49.9
vertex 28.4 27.5 49.2
endloop
endfacet
facet normal 0.094 0.456 0.885
outer loop
vertex 29.6 33.6 46
vertex 54.4 28.5 46
vertex 53.5 34.9 42.8
endloop
endfacet
facet normal 0.082 0.487 0.87
outer loop
vertex 29.6 33.6 46
vertex 52.3 37.8 41.5
vertex 54.2 39.8 40.2
endloop
endfacet
facet normal 0.096 0.44 0.893
outer loop
vertex 29.6 33.6 46
vertex 53.5 34.9 42.8
vertex 52.3 37.8 41.5
endloop
endfacet
facet normal 0.173 0.417 0.892
outer loop
vertex 19.5 27.9 49.9
vertex 18.3 26.9 50.6
vertex 17.7 23.3 52.4
endloop
endfacet
facet normal 0.012 0.474 0.881
outer loop
vertex 19.5 27.9 49.9
vertex 17.7 23.3 52.4
vertex 18.2 21.8 53.2
endloop
endfacet
facet normal 0.087 0.454 0.887
outer loop
vertex 19.5 27.9 49.9
vertex 26 20.4 53.1
vertex 27.3 26.4 49.9
endloop
endfacet
facet normal 0.094 0.458 0.884
outer loop
vertex 19.5 27.9 49.9
vertex 18.2 21.8 53.2
vertex 26 20.4 53.1
endloop
endfacet
facet normal 0.071 0.449 0.891
outer loop
vertex 19.9 33 47.3
vertex 18.8 29.4 49.2
vertex 19.5 27.9 49.9
endloop
endfacet
facet normal 0.099 0.458 0.883
outer loop
vertex 19.9 33 47.3
vertex 27.3 26.4 49.9
vertex 28.5 32.5 46.6
endloop
endfacet
facet normal 0.086 0.447 0.89
outer loop
vertex 19.9 33 47.3
vertex 19.5 27.9 49.9
vertex 27.3 26.4 49.9
endloop
endfacet
facet normal 0.08 0.414 0.907
outer loop
vertex 20.6 34.9 46.2
vertex 28.5 32.5 46.6
vertex 29.6 33.6 46
endloop
endfacet
facet normal 0.099 0.471 0.877
outer loop
vertex 20.6 34.9 46.2
vertex 19.9 33 47.3
vertex 28.5 32.5 46.6
endloop
endfacet
facet normal 0.079 0.409 0.909
outer loop
vertex 19.4 35.8 45.9
vertex 20.6 34.9 46.2
vertex 29.6 33.6 46
endloop
endfacet
facet normal 0.091 0.463 0.882
outer loop
vertex 19.4 35.8 45.9
vertex 29.6 33.6 46
vertex 54.2 39.8 40.2
endloop
endfacet
facet normal 0.096 0.462 0.882
outer loop
vertex -7.7 25.8 53.8
vertex -8.3 22.3 55.7
vertex 16.9 16.9 55.8
endloop
endfacet
facet normal 0.092 0.453 0.887
outer loop
vertex -7.7 25.8 53.8
vertex 16.9 16.9 55.8
vertex 17 20.8 53.8
endloop
endfacet
facet normal 0.002 0.477 0.879
outer loop
vertex -7.7 25.8 53.8
vertex -9.5 21.2 56.3
vertex -8.3 22.3 55.7
endloop
endfacet
facet normal 0.086 0.449 0.889
outer loop
vertex -8.3 27.3 53.1
vertex -9.5 21.2 56.3
vertex -7.7 25.8 53.8
endloop
endfacet
facet normal 0.087 0.434 0.897
outer loop
vertex -7.1 28.3 52.4
vertex 17.7 23.3 52.4
vertex 18.3 26.9 50.6
endloop
endfacet
facet normal 0.098 0.453 0.886
outer loop
vertex -18.1 21.7 57
vertex -8.9 19.7 57
vertex -9.5 21.2 56.3
endloop
endfacet
facet normal 0.098 0.452 0.886
outer loop
vertex -17.4 23.9 55.8
vertex -18.1 21.7 57
vertex -9.5 21.2 56.3
endloop
endfacet
facet normal 0.088 0.452 0.888
outer loop
vertex -6.4 31.9 50.5
vertex -7.1 28.3 52.4
vertex 18.3 26.9 50.6
endloop
endfacet
facet normal 0.147 0.442 0.885
outer loop
vertex -7.1 33.3 49.9
vertex -8.3 27.3 53.1
vertex -7.1 28.3 52.4
endloop
endfacet
facet normal 0.127 0.444 0.887
outer loop
vertex -7.1 33.3 49.9
vertex -7.1 28.3 52.4
vertex -6.4 31.9 50.5
endloop
endfacet
facet normal 0.092 0.448 0.889
outer loop
vertex -16.1 28.7 53.2
vertex -9.5 21.2 56.3
vertex -8.3 27.3 53.1
endloop
endfacet
facet normal 0.099 0.453 0.886
outer loop
vertex -16.1 28.7 53.2
vertex -17.4 23.9 55.8
vertex -9.5 21.2 56.3
endloop
endfacet
facet normal 0.056 0.464 0.884
outer loop
vertex -16.1 28.7 53.2
vertex -17.3 27.7 53.8
vertex -17.4 23.9 55.8
endloop
endfacet
facet normal 0.092 0.453 0.887
outer loop
vertex -5.2 38 47.3
vertex -5.8 34.4 49.2
vertex 18.8 29.4 49.2
endloop
endfacet
facet normal 0.088 0.444 0.892
outer loop
vertex -5.2 38 47.3
vertex 18.8 29.4 49.2
vertex 19.9 33 47.3
endloop
endfacet
facet normal 0.086 0.461 0.883
outer loop
vertex -5.9 39.4 46.6
vertex -7.1 33.3 49.9
vertex -5.8 34.4 49.2
endloop
endfacet
facet normal 0.037 0.462 0.886
outer loop
vertex -5.9 39.4 46.6
vertex -5.8 34.4 49.2
vertex -5.2 38 47.3
endloop
endfacet
facet normal -0.002 0.47 0.883
outer loop
vertex -14.8 34.9 49.9
vertex -16.6 30.2 52.4
vertex -16.1 28.7 53.2
endloop
endfacet
facet normal 0.094 0.454 0.886
outer loop
vertex -14.8 34.9 49.9
vertex -8.3 27.3 53.1
vertex -7.1 33.3 49.9
endloop
endfacet
facet normal 0.093 0.453 0.887
outer loop
vertex -14.8 34.9 49.9
vertex -16.1 28.7 53.2
vertex -8.3 27.3 53.1
endloop
endfacet
facet normal 0.132 0.426 0.895
outer loop
vertex -14.8 34.9 49.9
vertex -16 33.8 50.6
vertex -16.6 30.2 52.4
endloop
endfacet
facet normal 0.04 0.46 0.887
outer loop
vertex -14.7 39.9 47.3
vertex -15.4 36.3 49.2
vertex -14.8 34.9 49.9
endloop
endfacet
facet normal 0.095 0.459 0.883
outer loop
vertex -13.6 41 46.6
vertex -14.8 34.9 49.9
vertex -7.1 33.3 49.9
endloop
endfacet
facet normal 0.105 0.457 0.883
outer loop
vertex -13.6 41 46.6
vertex -14.7 39.9 47.3
vertex -14.8 34.9 49.9
endloop
endfacet
facet normal 0.095 0.459 0.883
outer loop
vertex -13.6 41 46.6
vertex -7.1 33.3 49.9
vertex -5.9 39.4 46.6
endloop
endfacet
facet normal 0.088 0.446 0.891
outer loop
vertex -14 42.2 46
vertex -5.9 39.4 46.6
vertex -4.9 40.4 46
endloop
endfacet
facet normal 0.098 0.471 0.877
outer loop
vertex -14 42.2 46
vertex -13.6 41 46.6
vertex -5.9 39.4 46.6
endloop
endfacet
facet normal 0.059 0.296 0.953
outer loop
vertex -14.9 42.7 45.9
vertex -14 42.2 46
vertex -4.9 40.4 46
endloop
endfacet
facet normal 0.063 0.316 0.947
outer loop
vertex -14.9 42.7 45.9
vertex -4.9 40.4 46
vertex -3.9 40.5 45.9
endloop
endfacet
facet normal 0.087 0.442 0.893
outer loop
vertex -42 32.8 53.8
vertex -43.2 29.2 55.7
vertex -17.4 23.9 55.8
endloop
endfacet
facet normal 0.095 0.462 0.882
outer loop
vertex -42 32.8 53.8
vertex -17.4 23.9 55.8
vertex -17.3 27.7 53.8
endloop
endfacet
facet normal 0.032 0.458 0.888
outer loop
vertex -42.6 34.2 53.1
vertex -43.2 29.2 55.7
vertex -42 32.8 53.8
endloop
endfacet
facet normal 0.093 0.454 0.886
outer loop
vertex -51.5 29.7 56.3
vertex -52.8 28.6 57
vertex -43.6 26.9 56.9
endloop
endfacet
facet normal 0.091 0.448 0.889
outer loop
vertex -51.5 29.7 56.3
vertex -43.6 26.9 56.9
vertex -43.2 29.2 55.7
endloop
endfacet
facet normal 0.086 0.434 0.897
outer loop
vertex -40.7 38.9 50.5
vertex -16.6 30.2 52.4
vertex -16 33.8 50.6
endloop
endfacet
facet normal 0.093 0.451 0.888
outer loop
vertex -40.7 38.9 50.5
vertex -41.4 35.3 52.4
vertex -16.6 30.2 52.4
endloop
endfacet
facet normal 0.108 0.448 0.888
outer loop
vertex -40.7 38.9 50.5
vertex -42.6 34.2 53.1
vertex -41.4 35.3 52.4
endloop
endfacet
facet normal 0.122 0.442 0.889
outer loop
vertex -41.4 40.3 49.9
vertex -42.6 34.2 53.1
vertex -40.7 38.9 50.5
endloop
endfacet
facet normal 0.091 0.448 0.889
outer loop
vertex -50.3 35.8 53.1
vertex -51.5 29.7 56.3
vertex -43.2 29.2 55.7
endloop
endfacet
facet normal 0.094 0.45 0.888
outer loop
vertex -50.3 35.8 53.1
vertex -43.2 29.2 55.7
vertex -42.6 34.2 53.1
endloop
endfacet
facet normal 0.095 0.452 0.887
outer loop
vertex -50.3 35.8 53.1
vertex -51.6 34.7 53.8
vertex -52.2 31.1 55.7
endloop
endfacet
facet normal 0.122 0.442 0.889
outer loop
vertex -50.3 35.8 53.1
vertex -52.2 31.1 55.7
vertex -51.5 29.7 56.3
endloop
endfacet
facet normal 0.093 0.448 0.889
outer loop
vertex -50.3 35.8 53.1
vertex -42.6 34.2 53.1
vertex -41.4 40.3 49.9
endloop
endfacet
facet normal 0.091 0.451 0.888
outer loop
vertex -39.5 44.9 47.3
vertex -15.4 36.3 49.2
vertex -14.7 39.9 47.3
endloop
endfacet
facet normal 0.095 0.462 0.882
outer loop
vertex -39.5 44.9 47.3
vertex -40.1 41.4 49.2
vertex -15.4 36.3 49.2
endloop
endfacet
facet normal 0.082 0.465 0.882
outer loop
vertex -39.5 44.9 47.3
vertex -41.4 40.3 49.9
vertex -40.1 41.4 49.2
endloop
endfacet
facet normal 0.099 0.458 0.883
outer loop
vertex -40.2 46.4 46.6
vertex -41.4 40.3 49.9
vertex -39.5 44.9 47.3
endloop
endfacet
facet normal 0.089 0.455 0.886
outer loop
vertex -49.1 41.8 49.9
vertex -50.3 35.8 53.1
vertex -41.4 40.3 49.9
endloop
endfacet
facet normal 0.178 0.412 0.894
outer loop
vertex -49.1 41.8 49.9
vertex -50.3 40.8 50.6
vertex -51 37.2 52.4
endloop
endfacet
facet normal 0.042 0.464 0.885
outer loop
vertex -49.1 41.8 49.9
vertex -51 37.2 52.4
vertex -50.3 35.8 53.1
endloop
endfacet
facet normal 0.095 0.454 0.886
outer loop
vertex -35.8 52.9 42.9
vertex -38.9 47.5 46
vertex -14.9 42.7 45.9
endloop
endfacet
facet normal 0.099 0.462 0.881
outer loop
vertex -33.9 54.4 41.9
vertex -35.8 52.9 42.9
vertex -14.9 42.7 45.9
endloop
endfacet
facet normal 0.101 0.459 0.883
outer loop
vertex -49.1 46.8 47.3
vertex -49.8 43.3 49.2
vertex -49.1 41.8 49.9
endloop
endfacet
facet normal 0.089 0.459 0.884
outer loop
vertex -47.8 47.9 46.6
vertex -49.1 41.8 49.9
vertex -41.4 40.3 49.9
endloop
endfacet
facet normal 0.087 0.46 0.884
outer loop
vertex -47.8 47.9 46.6
vertex -49.1 46.8 47.3
vertex -49.1 41.8 49.9
endloop
endfacet
facet normal 0.091 0.46 0.883
outer loop
vertex -47.8 47.9 46.6
vertex -41.4 40.3 49.9
vertex -40.2 46.4 46.6
endloop
endfacet
facet normal 0.09 0.461 0.883
outer loop
vertex -97.1 19.2 66.4
vertex -18.1 21.7 57
vertex -43.6 26.9 56.9
endloop
endfacet
facet normal 0.093 0.45 0.888
outer loop
vertex -97.1 19.2 66.4
vertex -43.6 26.9 56.9
vertex -52.8 28.6 57
endloop
endfacet
facet normal 0.093 0.429 0.898
outer loop
vertex -97.1 19.2 66.4
vertex -8.9 19.7 57
vertex -18.1 21.7 57
endloop
endfacet
facet normal 0.09 0.449 0.889
outer loop
vertex -33.5 56.1 41
vertex -33.9 54.4 41.9
vertex -14.9 42.7 45.9
endloop
endfacet
facet normal 0.092 0.457 0.885
outer loop
vertex -34.4 57.7 40.2
vertex -3.9 40.5 45.9
vertex 19.4 35.8 45.9
endloop
endfacet
facet normal 0.139 0.504 0.852
outer loop
vertex -34.4 57.7 40.2
vertex -33.5 56.1 41
vertex -14.9 42.7 45.9
endloop
endfacet
facet normal 0.091 0.455 0.886
outer loop
vertex -34.4 57.7 40.2
vertex -14.9 42.7 45.9
vertex -3.9 40.5 45.9
endloop
endfacet
facet normal 0.092 0.457 0.885
outer loop
vertex -34.4 57.7 40.2
vertex 19.4 35.8 45.9
vertex 54.2 39.8 40.2
endloop
endfacet
facet normal 0.092 0.454 0.886
outer loop
vertex -77.5 33.6 57
vertex -97.1 19.2 66.4
vertex -52.8 28.6 57
endloop
endfacet
facet normal 0.06 0.299 0.952
outer loop
vertex -36.2 58.7 40
vertex -34.4 57.7 40.2
vertex 54.2 39.8 40.2
endloop
endfacet
facet normal 0.074 0.366 0.928
outer loop
vertex -36.2 58.7 40
vertex 54.2 39.8 40.2
vertex 56.2 39.9 40
endloop
endfacet
facet normal 0.09 0.455 0.886
outer loop
vertex -78.2 35.1 56.3
vertex -97.1 19.2 66.4
vertex -77.5 33.6 57
endloop
endfacet
facet normal 0.088 0.457 0.885
outer loop
vertex -46.2 55.1 42.8
vertex -38.9 47.5 46
vertex -35.8 52.9 42.9
endloop
endfacet
facet normal 0.089 0.449 0.889
outer loop
vertex -46.2 55.1 42.8
vertex -47.8 47.9 46.6
vertex -40.2 46.4 46.6
endloop
endfacet
facet normal 0.052 0.43 0.901
outer loop
vertex -46.2 55.1 42.8
vertex -40.2 46.4 46.6
vertex -38.9 47.5 46
endloop
endfacet
facet normal 0.165 0.432 0.887
outer loop
vertex -46.2 55.1 42.8
vertex -48.5 49.4 46
vertex -47.8 47.9 46.6
endloop
endfacet
facet normal 0.092 0.453 0.887
outer loop
vertex -76.3 39.7 53.8
vertex -52.2 31.1 55.7
vertex -51.6 34.7 53.8
endloop
endfacet
facet normal 0.095 0.462 0.882
outer loop
vertex -76.3 39.7 53.8
vertex -76.9 36.2 55.7
vertex -52.2 31.1 55.7
endloop
endfacet
facet normal 0.103 0.455 0.885
outer loop
vertex -47.3 57.1 41.9
vertex -48.5 49.4 46
vertex -46.2 55.1 42.8
endloop
endfacet
facet normal 0.101 0.445 0.89
outer loop
vertex -76.9 41.2 53.1
vertex -97.1 19.2 66.4
vertex -78.2 35.1 56.3
endloop
endfacet
facet normal 0.117 0.458 0.881
outer loop
vertex -76.9 41.2 53.1
vertex -76.9 36.2 55.7
vertex -76.3 39.7 53.8
endloop
endfacet
facet normal 0.019 0.461 0.887
outer loop
vertex -76.9 41.2 53.1
vertex -78.2 35.1 56.3
vertex -76.9 36.2 55.7
endloop
endfacet
facet normal 0.084 0.433 0.898
outer loop
vertex -75 45.8 50.5
vertex -51 37.2 52.4
vertex -50.3 40.8 50.6
endloop
endfacet
facet normal 0.095 0.46 0.883
outer loop
vertex -75 45.8 50.5
vertex -75.7 42.3 52.4
vertex -51 37.2 52.4
endloop
endfacet
facet normal 0.102 0.452 0.886
outer loop
vertex -75.7 47.2 49.9
vertex -76.9 41.2 53.1
vertex -75.7 42.3 52.4
endloop
endfacet
facet normal 0.144 0.45 0.881
outer loop
vertex -75.7 47.2 49.9
vertex -75.7 42.3 52.4
vertex -75 45.8 50.5
endloop
endfacet
facet normal 0.092 0.453 0.887
outer loop
vertex -73.8 51.9 47.3
vertex -74.4 48.3 49.2
vertex -49.8 43.3 49.2
endloop
endfacet
facet normal 0.095 0.46 0.883
outer loop
vertex -73.8 51.9 47.3
vertex -49.8 43.3 49.2
vertex -49.1 46.8 47.3
endloop
endfacet
facet normal 0.086 0.461 0.883
outer loop
vertex -74.5 53.3 46.6
vertex -75.7 47.2 49.9
vertex -74.4 48.3 49.2
endloop
endfacet
facet normal 0.037 0.462 0.886
outer loop
vertex -74.5 53.3 46.6
vertex -74.4 48.3 49.2
vertex -73.8 51.9 47.3
endloop
endfacet
facet normal 0.092 0.457 0.885
outer loop
vertex -73.2 54.4 46
vertex -48.5 49.4 46
vertex -47.3 57.1 41.9
endloop
endfacet
facet normal 0.093 0.453 0.887
outer loop
vertex -73.2 54.4 46
vertex -47.3 57.1 41.9
vertex -47 58.8 41
endloop
endfacet
facet normal 0.055 0.427 0.902
outer loop
vertex -86.7 70.5 39.2
vertex -74.5 53.3 46.6
vertex -73.2 54.4 46
endloop
endfacet
facet normal 0.061 0.33 0.942
outer loop
vertex -86.7 70.5 39.2
vertex -45.5 60 40.2
vertex -43.5 60.2 40
endloop
endfacet
facet normal 0.097 0.465 0.88
outer loop
vertex -86.7 70.5 39.2
vertex -47 58.8 41
vertex -45.5 60 40.2
endloop
endfacet
facet normal 0.092 0.452 0.887
outer loop
vertex -86.7 70.5 39.2
vertex -97.1 19.2 66.4
vertex -76.9 41.2 53.1
endloop
endfacet
facet normal 0.093 0.453 0.887
outer loop
vertex -86.7 70.5 39.2
vertex -73.2 54.4 46
vertex -47 58.8 41
endloop
endfacet
facet normal 0.098 0.453 0.886
outer loop
vertex -86.7 70.5 39.2
vertex -76.9 41.2 53.1
vertex -75.7 47.2 49.9
endloop
endfacet
facet normal 0.108 0.457 0.883
outer loop
vertex -86.7 70.5 39.2
vertex -75.7 47.2 49.9
vertex -74.5 53.3 46.6
endloop
endfacet
facet normal 0.094 0.462 0.882
outer loop
vertex 107.3 31.1 39.2
vertex -86.7 70.5 39.2
vertex -43.5 60.2 40
endloop
endfacet
facet normal 0.08 0.389 0.918
outer loop
vertex 107.3 31.1 39.2
vertex -43.5 60.2 40
vertex -36.2 58.7 40
endloop
endfacet
facet normal 0.091 0.446 0.89
outer loop
vertex 107.3 31.1 39.2
vertex -36.2 58.7 40
vertex 56.2 39.9 40
endloop
endfacet
facet normal 0.079 0.376 0.923
outer loop
vertex 107.3 31.1 39.2
vertex 56.2 39.9 40
vertex 65 37.8 40.1
endloop
endfacet
facet normal 0.092 0.452 0.887
outer loop
vertex -97.1 19.2 66.4
vertex 96.9 -20.1 66.4
vertex 16.2 14.7 57
endloop
endfacet
facet normal 0.092 0.46 0.883
outer loop
vertex -97.1 19.2 66.4
vertex 16.2 14.7 57
vertex -8.9 19.7 57
endloop
endfacet
facet normal 0.894 -0.447 0
outer loop
vertex 105.2 -58.6 -0.6
vertex 105.3 -58.4 -1.5
vertex 105.6 -57.8 -1.1
endloop
endfacet
facet normal 0.068 -0.926 0.372
outer loop
vertex 103.1 -59.2 0
vertex 103.4 -59.5 -0.8
vertex 104.2 -59.2 -0.2
endloop
endfacet
facet normal 0.706 -0.675 -0.215
outer loop
vertex 104.5 -59.3 -1.3
vertex 104.7 -58.9 -1.9
vertex 105.3 -58.4 -1.5
endloop
endfacet
facet normal 0.738 -0.671 -0.067
outer loop
vertex 104.5 -59.3 -1.3
vertex 105.3 -58.4 -1.5
vertex 105.2 -58.6 -0.6
endloop
endfacet
facet normal 0.566 -0.793 0.226
outer loop
vertex 104.5 -59.3 -1.3
vertex 105.2 -58.6 -0.6
vertex 104.2 -59.2 -0.2
endloop
endfacet
facet normal 0.219 -0.971 0.094
outer loop
vertex 104.5 -59.3 -1.3
vertex 103.4 -59.5 -0.8
vertex 103.7 -59.5 -1.5
endloop
endfacet
facet normal 0.244 -0.958 0.154
outer loop
vertex 104.5 -59.3 -1.3
vertex 104.2 -59.2 -0.2
vertex 103.4 -59.5 -0.8
endloop
endfacet
facet normal -0.168 -0.871 0.462
outer loop
vertex 96.3 -23.1 65.5
vertex 103.1 -59.2 0
vertex 108.6 -32 53.2
endloop
endfacet
facet normal -0.151 -0.867 0.476
outer loop
vertex 96.3 -23.1 65.5
vertex 108.6 -32 53.2
vertex 109 -29.6 57.7
endloop
endfacet
facet normal -0.132 -0.857 0.498
outer loop
vertex 96.3 -23.1 65.5
vertex 109 -29.6 57.7
vertex 101.1 -23.9 65.4
endloop
endfacet
facet normal -0.219 -0.868 0.446
outer loop
vertex 2.6 -25.7 24.8
vertex -1.8 -26.8 20.5
vertex 23.2 -59.9 -31.7
endloop
endfacet
facet normal -0.148 -0.869 0.472
outer loop
vertex 4.6 -24.9 26.9
vertex 2.6 -25.7 24.8
vertex 23.2 -59.9 -31.7
endloop
endfacet
facet normal -0.176 -0.869 0.463
outer loop
vertex 9.1 -23.6 31.1
vertex 23.2 -59.9 -31.7
vertex 103.1 -59.2 0
endloop
endfacet
facet normal -0.177 -0.87 0.461
outer loop
vertex 9.1 -23.6 31.1
vertex 103.1 -59.2 0
vertex 96.3 -23.1 65.5
endloop
endfacet
facet normal -0.18 -0.869 0.462
outer loop
vertex 9.1 -23.6 31.1
vertex 4.6 -24.9 26.9
vertex 23.2 -59.9 -31.7
endloop
endfacet
facet normal -0.157 -0.866 0.474
outer loop
vertex -8.4 -26.7 18.5
vertex 23.2 -59.9 -31.7
vertex -1.8 -26.8 20.5
endloop
endfacet
facet normal -0.177 -0.869 0.462
outer loop
vertex -18.3 -27.8 12.8
vertex -44.7 -46.1 -31.7
vertex 23.2 -59.9 -31.7
endloop
endfacet
facet normal -0.172 -0.868 0.466
outer loop
vertex -18.3 -27.8 12.8
vertex 23.2 -59.9 -31.7
vertex -8.4 -26.7 18.5
endloop
endfacet
facet normal -0.198 -0.883 0.424
outer loop
vertex -14.6 -24.3 20.6
vertex -15.3 -25.2 18.4
vertex -8.4 -26.7 18.5
endloop
endfacet
facet normal 0.234 -0.924 0.303
outer loop
vertex -14.6 -24.3 20.6
vertex -18.3 -27.8 12.8
vertex -15.3 -25.2 18.4
endloop
endfacet
facet normal -0.176 -0.869 0.462
outer loop
vertex -118 -14.4 0
vertex -44.7 -46.1 -31.7
vertex -18.3 -27.8 12.8
endloop
endfacet
facet normal -0.177 -0.87 0.461
outer loop
vertex -97.7 16.3 65.5
vertex -12.2 -21.5 26.9
vertex -10.6 -19.6 31.1
endloop
endfacet
facet normal -0.187 -0.875 0.446
outer loop
vertex -97.7 16.3 65.5
vertex -14.6 -24.3 20.6
vertex -13 -22.5 24.8
endloop
endfacet
facet normal -0.17 -0.867 0.469
outer loop
vertex -97.7 16.3 65.5
vertex -18.3 -27.8 12.8
vertex -14.6 -24.3 20.6
endloop
endfacet
facet normal -0.167 -0.864 0.475
outer loop
vertex -97.7 16.3 65.5
vertex -13 -22.5 24.8
vertex -12.2 -21.5 26.9
endloop
endfacet
facet normal -0.176 -0.869 0.462
outer loop
vertex -97.7 16.3 65.5
vertex -118 -14.4 0
vertex -18.3 -27.8 12.8
endloop
endfacet
facet normal -0.184 -0.867 0.463
outer loop
vertex -112 15 57.4
vertex -118 -14.4 0
vertex -97.7 16.3 65.5
endloop
endfacet
facet normal -0.194 -0.856 0.48
outer loop
vertex -112 15 57.4
vertex -97.7 16.3 65.5
vertex -102.8 17.4 65.4
endloop
endfacet
facet normal -0.177 -0.87 0.46
outer loop
vertex -97.7 16.3 65.5
vertex 9.1 -23.6 31.1
vertex 96.3 -23.1 65.5
endloop
endfacet
facet normal -0.177 -0.87 0.461
outer loop
vertex -97.7 16.3 65.5
vertex -10.6 -19.6 31.1
vertex 9.1 -23.6 31.1
endloop
endfacet
facet normal -0.173 -0.854 0.49
outer loop
vertex -12.2 -21.5 26.9
vertex 2.6 -25.7 24.8
vertex 4.6 -24.9 26.9
endloop
endfacet
facet normal -0.177 -0.861 0.477
outer loop
vertex -12.2 -21.5 26.9
vertex -13 -22.5 24.8
vertex 2.6 -25.7 24.8
endloop
endfacet
facet normal -0.163 -0.854 0.495
outer loop
vertex -14.6 -24.3 20.6
vertex -8.4 -26.7 18.5
vertex -1.8 -26.8 20.5
endloop
endfacet
facet normal -0.102 -0.435 -0.895
outer loop
vertex 51.7 -44.9 -44.8
vertex 95.7 -26.4 -58.8
vertex 50.7 -45.9 -44.2
endloop
endfacet
facet normal -0.148 -0.359 -0.921
outer loop
vertex 23.4 -59 -34.7
vertex 49.7 -46 -44
vertex 50.7 -45.9 -44.2
endloop
endfacet
facet normal -0.144 -0.45 -0.881
outer loop
vertex 51.7 -40 -47.3
vertex 51.7 -44.9 -44.8
vertex 51 -43.5 -45.4
endloop
endfacet
facet normal -0.087 -0.461 -0.883
outer loop
vertex 52.9 -38.8 -48.1
vertex 95.7 -26.4 -58.8
vertex 51.7 -44.9 -44.8
endloop
endfacet
facet normal -0.138 -0.45 -0.882
outer loop
vertex 52.9 -38.8 -48.1
vertex 51.7 -44.9 -44.8
vertex 51.7 -40 -47.3
endloop
endfacet
facet normal -0.122 -0.442 -0.889
outer loop
vertex 54.1 -32.7 -51.3
vertex 52.9 -38.8 -48.1
vertex 52.2 -37.4 -48.7
endloop
endfacet
facet normal -0.092 -0.448 -0.889
outer loop
vertex 54.1 -32.7 -51.3
vertex 95.7 -26.4 -58.8
vertex 52.9 -38.8 -48.1
endloop
endfacet
facet normal -0.052 -0.467 -0.883
outer loop
vertex 54.1 -32.7 -51.3
vertex 52.2 -37.4 -48.7
vertex 53 -33.9 -50.6
endloop
endfacet
facet normal -0.09 -0.452 -0.887
outer loop
vertex 29.7 -41.8 -44.1
vertex 49.7 -46 -44
vertex 23.4 -59 -34.7
endloop
endfacet
facet normal -0.093 -0.447 -0.89
outer loop
vertex 55.4 -26.6 -54.5
vertex 95.7 -26.4 -58.8
vertex 54.1 -32.7 -51.3
endloop
endfacet
facet normal -0.12 -0.441 -0.889
outer loop
vertex 55.4 -26.6 -54.5
vertex 54.1 -32.7 -51.3
vertex 53.4 -31.3 -51.9
endloop
endfacet
facet normal -0.054 -0.466 -0.883
outer loop
vertex 55.4 -26.6 -54.5
vertex 53.4 -31.3 -51.9
vertex 54.3 -27.8 -53.8
endloop
endfacet
facet normal -0.092 -0.46 -0.883
outer loop
vertex 55.4 -26.6 -54.5
vertex 96.9 -20.5 -62
vertex 95.7 -26.4 -58.8
endloop
endfacet
facet normal -0.043 -0.467 -0.883
outer loop
vertex 29.1 -40.8 -44.6
vertex 29.7 -41.8 -44.1
vertex 23.4 -59 -34.7
endloop
endfacet
facet normal -0.086 -0.484 -0.871
outer loop
vertex 54.6 -25.2 -55.2
vertex 96.9 -20.5 -62
vertex 55.4 -26.6 -54.5
endloop
endfacet
facet normal -0.083 -0.433 -0.898
outer loop
vertex 30.9 -35.7 -47.3
vertex 51 -43.5 -45.4
vertex 30.2 -39.3 -45.5
endloop
endfacet
facet normal -0.095 -0.46 -0.883
outer loop
vertex 30.9 -35.7 -47.3
vertex 51.7 -40 -47.3
vertex 51 -43.5 -45.4
endloop
endfacet
facet normal -0.135 -0.441 -0.887
outer loop
vertex 30.3 -34.7 -47.8
vertex 30.2 -39.3 -45.5
vertex 29.2 -40 -45
endloop
endfacet
facet normal 0 -0.447 -0.894
outer loop
vertex 30.3 -34.7 -47.8
vertex 30.9 -35.7 -47.3
vertex 30.2 -39.3 -45.5
endloop
endfacet
facet normal -0.092 -0.456 -0.885
outer loop
vertex 32.2 -29.7 -50.6
vertex 52.2 -37.4 -48.7
vertex 30.8 -33.3 -48.6
endloop
endfacet
facet normal -0.093 -0.459 -0.884
outer loop
vertex 32.2 -29.7 -50.6
vertex 53 -33.9 -50.6
vertex 52.2 -37.4 -48.7
endloop
endfacet
facet normal -0.166 -0.429 -0.888
outer loop
vertex 31.5 -28.6 -51
vertex 32.2 -29.7 -50.6
vertex 30.8 -33.3 -48.6
endloop
endfacet
facet normal -0.092 -0.458 -0.884
outer loop
vertex 33.4 -23.6 -53.8
vertex 53.4 -31.3 -51.9
vertex 32.1 -27.2 -51.8
endloop
endfacet
facet normal -0.092 -0.457 -0.885
outer loop
vertex 33.4 -23.6 -53.8
vertex 54.3 -27.8 -53.8
vertex 53.4 -31.3 -51.9
endloop
endfacet
facet normal -0.143 -0.441 -0.886
outer loop
vertex 32.8 -22.6 -54.2
vertex 33.4 -23.6 -53.8
vertex 32.1 -27.2 -51.8
endloop
endfacet
facet normal -0.094 -0.446 -0.89
outer loop
vertex 34.6 -21 -55.2
vertex 96.9 -20.5 -62
vertex 54.6 -25.2 -55.2
endloop
endfacet
facet normal -0.092 -0.453 -0.887
outer loop
vertex -44.5 -45.2 -34.7
vertex 29.1 -40.8 -44.6
vertex 23.4 -59 -34.7
endloop
endfacet
facet normal -0.141 -0.449 -0.882
outer loop
vertex -42.7 -26.3 -44.6
vertex -44.5 -45.2 -34.7
vertex -43.6 -27 -44.1
endloop
endfacet
facet normal -0.092 -0.455 -0.886
outer loop
vertex -42.7 -26.3 -44.6
vertex 29.1 -40.8 -44.6
vertex -44.5 -45.2 -34.7
endloop
endfacet
facet normal -0.089 -0.437 -0.895
outer loop
vertex -42.5 -25.4 -45
vertex 29.2 -40 -45
vertex 29.1 -40.8 -44.6
endloop
endfacet
facet normal -0.092 -0.45 -0.888
outer loop
vertex -42.5 -25.4 -45
vertex 30.3 -34.7 -47.8
vertex 29.2 -40 -45
endloop
endfacet
facet normal -0.079 -0.39 -0.917
outer loop
vertex -42.5 -25.4 -45
vertex 29.1 -40.8 -44.6
vertex -42.7 -26.3 -44.6
endloop
endfacet
facet normal -0.157 -0.447 -0.881
outer loop
vertex -42.4 -20.9 -47.3
vertex -42.5 -25.4 -45
vertex -43.1 -24.4 -45.4
endloop
endfacet
facet normal -0.092 -0.457 -0.885
outer loop
vertex -41.4 -20.2 -47.8
vertex 30.3 -34.7 -47.8
vertex -42.5 -25.4 -45
endloop
endfacet
facet normal -0.128 -0.449 -0.884
outer loop
vertex -41.4 -20.2 -47.8
vertex -42.5 -25.4 -45
vertex -42.4 -20.9 -47.3
endloop
endfacet
facet normal -0.079 -0.39 -0.917
outer loop
vertex -41.2 -19.3 -48.2
vertex 30.3 -34.7 -47.8
vertex -41.4 -20.2 -47.8
endloop
endfacet
facet normal -0.096 -0.468 -0.879
outer loop
vertex -41.2 -19.3 -48.2
vertex 30.8 -33.3 -48.6
vertex 30.3 -34.7 -47.8
endloop
endfacet
facet normal -0.046 -0.472 -0.88
outer loop
vertex -40.6 -14.7 -50.7
vertex -41.2 -19.3 -48.2
vertex -41.9 -18.3 -48.7
endloop
endfacet
facet normal -0.095 -0.466 -0.88
outer loop
vertex -40.6 -14.7 -50.7
vertex 30.8 -33.3 -48.6
vertex -41.2 -19.3 -48.2
endloop
endfacet
facet normal -0.089 -0.442 -0.892
outer loop
vertex -40.6 -14.7 -50.7
vertex 31.5 -28.6 -51
vertex 30.8 -33.3 -48.6
endloop
endfacet
facet normal -0.093 -0.464 -0.881
outer loop
vertex -40 -13.3 -51.5
vertex 31.5 -28.6 -51
vertex -40.6 -14.7 -50.7
endloop
endfacet
facet normal -0.093 -0.464 -0.881
outer loop
vertex -40 -13.3 -51.5
vertex 32.1 -27.2 -51.8
vertex 31.5 -28.6 -51
endloop
endfacet
facet normal -0.09 -0.45 -0.889
outer loop
vertex -40 -13.3 -51.5
vertex 32.8 -22.6 -54.2
vertex 32.1 -27.2 -51.8
endloop
endfacet
facet normal -0.095 -0.453 -0.886
outer loop
vertex -63.7 -23 -44
vertex -43.6 -27 -44.1
vertex -44.5 -45.2 -34.7
endloop
endfacet
facet normal -0.09 -0.442 -0.892
outer loop
vertex -39.3 -8.6 -53.9
vertex 32.8 -22.6 -54.2
vertex -40 -13.3 -51.5
endloop
endfacet
facet normal -0.166 -0.429 -0.888
outer loop
vertex -39.3 -8.6 -53.9
vertex -40 -13.3 -51.5
vertex -40.7 -12.2 -51.9
endloop
endfacet
facet normal 0.055 -0.345 -0.937
outer loop
vertex -64.6 -22.6 -44.2
vertex -63.7 -23 -44
vertex -44.5 -45.2 -34.7
endloop
endfacet
facet normal -0.095 -0.468 -0.879
outer loop
vertex -38.8 -7.2 -54.7
vertex 32.8 -22.6 -54.2
vertex -39.3 -8.6 -53.9
endloop
endfacet
facet normal -0.096 -0.475 -0.875
outer loop
vertex -38.8 -7.2 -54.7
vertex 32.9 -21.7 -54.7
vertex 32.8 -22.6 -54.2
endloop
endfacet
facet normal -0.095 -0.473 -0.876
outer loop
vertex -39.2 -6.4 -55.1
vertex 33.6 -21.1 -55.1
vertex 32.9 -21.7 -54.7
endloop
endfacet
facet normal -0.098 -0.484 -0.87
outer loop
vertex -39.2 -6.4 -55.1
vertex 32.9 -21.7 -54.7
vertex -38.8 -7.2 -54.7
endloop
endfacet
facet normal -0.089 -0.461 -0.883
outer loop
vertex -63.9 -20.2 -45.5
vertex -42.4 -20.9 -47.3
vertex -43.1 -24.4 -45.4
endloop
endfacet
facet normal -0.063 -0.314 -0.947
outer loop
vertex -40.1 -5.9 -55.2
vertex 34.6 -21 -55.2
vertex 33.6 -21.1 -55.1
endloop
endfacet
facet normal -0.06 -0.299 -0.952
outer loop
vertex -40.1 -5.9 -55.2
vertex 33.6 -21.1 -55.1
vertex -39.2 -6.4 -55.1
endloop
endfacet
facet normal -0.089 -0.432 -0.898
outer loop
vertex -63.2 -16.6 -47.3
vertex -42.4 -20.9 -47.3
vertex -63.9 -20.2 -45.5
endloop
endfacet
facet normal -0.185 -0.411 -0.893
outer loop
vertex -63.2 -16.6 -47.3
vertex -63.9 -20.2 -45.5
vertex -65.1 -21.4 -44.7
endloop
endfacet
facet normal -0.003 -0.475 -0.88
outer loop
vertex -63.9 -15.3 -48
vertex -63.2 -16.6 -47.3
vertex -65.1 -21.4 -44.7
endloop
endfacet
facet normal -0.092 -0.458 -0.884
outer loop
vertex -61.9 -10.6 -50.6
vertex -40.6 -14.7 -50.7
vertex -41.9 -18.3 -48.7
endloop
endfacet
facet normal -0.093 -0.459 -0.884
outer loop
vertex -61.9 -10.6 -50.6
vertex -41.9 -18.3 -48.7
vertex -62.7 -14.1 -48.7
endloop
endfacet
facet normal -0.066 -0.452 -0.889
outer loop
vertex -62.6 -9.2 -51.2
vertex -62.7 -14.1 -48.7
vertex -63.9 -15.3 -48
endloop
endfacet
facet normal -0.139 -0.448 -0.883
outer loop
vertex -62.6 -9.2 -51.2
vertex -61.9 -10.6 -50.6
vertex -62.7 -14.1 -48.7
endloop
endfacet
facet normal -0.092 -0.456 -0.885
outer loop
vertex -60.7 -4.5 -53.8
vertex -39.3 -8.6 -53.9
vertex -40.7 -12.2 -51.9
endloop
endfacet
facet normal -0.093 -0.459 -0.884
outer loop
vertex -60.7 -4.5 -53.8
vertex -40.7 -12.2 -51.9
vertex -61.5 -8 -51.9
endloop
endfacet
facet normal -0.073 -0.452 -0.889
outer loop
vertex -61.4 -3.1 -54.4
vertex -61.5 -8 -51.9
vertex -62.6 -9.2 -51.2
endloop
endfacet
facet normal -0.139 -0.448 -0.883
outer loop
vertex -61.4 -3.1 -54.4
vertex -60.7 -4.5 -53.8
vertex -61.5 -8 -51.9
endloop
endfacet
facet normal -0.009 -0.388 -0.922
outer loop
vertex -98.4 12.9 -58.8
vertex -65.1 -21.4 -44.7
vertex -64.6 -22.6 -44.2
endloop
endfacet
facet normal -0.098 -0.458 -0.883
outer loop
vertex -98.4 12.9 -58.8
vertex -63.9 -15.3 -48
vertex -65.1 -21.4 -44.7
endloop
endfacet
facet normal -0.088 -0.448 -0.89
outer loop
vertex -98.4 12.9 -58.8
vertex -62.6 -9.2 -51.2
vertex -63.9 -15.3 -48
endloop
endfacet
facet normal -0.088 -0.449 -0.889
outer loop
vertex -98.4 12.9 -58.8
vertex -61.4 -3.1 -54.4
vertex -62.6 -9.2 -51.2
endloop
endfacet
facet normal -0.091 -0.454 -0.886
outer loop
vertex -97.2 18.9 -62
vertex -61.4 -3.1 -54.4
vertex -98.4 12.9 -58.8
endloop
endfacet
facet normal -0.092 -0.455 -0.886
outer loop
vertex -97.2 18.9 -62
vertex -40.1 -5.9 -55.2
vertex -60.3 -2 -55.1
endloop
endfacet
facet normal -0.098 -0.463 -0.881
outer loop
vertex -97.2 18.9 -62
vertex -60.3 -2 -55.1
vertex -61.4 -3.1 -54.4
endloop
endfacet
facet normal -0.126 -0.478 -0.87
outer loop
vertex -98.4 12.9 -58.8
vertex -64.6 -22.6 -44.2
vertex -44.5 -45.2 -34.7
endloop
endfacet
facet normal -0.093 -0.45 -0.888
outer loop
vertex 23.4 -59 -34.7
vertex 50.7 -45.9 -44.2
vertex 95.7 -26.4 -58.8
endloop
endfacet
facet normal -0.093 -0.456 -0.885
outer loop
vertex 96.9 -20.5 -62
vertex -40.1 -5.9 -55.2
vertex -97.2 18.9 -62
endloop
endfacet
facet normal -0.093 -0.459 -0.884
outer loop
vertex 96.9 -20.5 -62
vertex 34.6 -21 -55.2
vertex -40.1 -5.9 -55.2
endloop
endfacet
facet normal -0.959 0.033 -0.282
outer loop
vertex -111.4 27.6 -51
vertex -112.7 15.5 -48
vertex -114.4 13.9 -42.4
endloop
endfacet
facet normal -0.886 -0.078 -0.457
outer loop
vertex -109.3 24.4 -56.1
vertex -110.5 16.9 -52.5
vertex -112.7 15.5 -48
endloop
endfacet
facet normal -0.924 0.004 -0.383
outer loop
vertex -109.3 24.4 -56.1
vertex -112.7 15.5 -48
vertex -111.4 27.6 -51
endloop
endfacet
facet normal -0.763 -0.176 -0.622
outer loop
vertex -107.6 17.4 -56.2
vertex -110.5 16.9 -52.5
vertex -109.3 24.4 -56.1
endloop
endfacet
facet normal -0.746 -0.172 -0.643
outer loop
vertex -106.1 22.1 -59.2
vertex -107.6 17.4 -56.2
vertex -109.3 24.4 -56.1
endloop
endfacet
facet normal -0.597 -0.288 -0.749
outer loop
vertex -104.5 16.7 -58.4
vertex -107.6 17.4 -56.2
vertex -106.1 22.1 -59.2
endloop
endfacet
facet normal -0.393 -0.404 -0.826
outer loop
vertex -102 20.2 -61.3
vertex -101.5 14.8 -58.9
vertex -104.5 16.7 -58.4
endloop
endfacet
facet normal -0.537 -0.277 -0.797
outer loop
vertex -102 20.2 -61.3
vertex -104.5 16.7 -58.4
vertex -106.1 22.1 -59.2
endloop
endfacet
facet normal -0.23 -0.422 -0.877
outer loop
vertex -97.2 18.9 -62
vertex -98.4 12.9 -58.8
vertex -101.5 14.8 -58.9
endloop
endfacet
facet normal -0.24 -0.413 -0.879
outer loop
vertex -97.2 18.9 -62
vertex -101.5 14.8 -58.9
vertex -102 20.2 -61.3
endloop
endfacet
facet normal -0.833 0.383 0.398
outer loop
vertex -103.3 67.9 28
vertex -113.1 16.4 57
vertex -110.5 18 60.9
endloop
endfacet
facet normal -0.948 0.272 0.163
outer loop
vertex -103.3 67.9 28
vertex -114.3 15.1 52.2
vertex -113.1 16.4 57
endloop
endfacet
facet normal -0.85 0.37 0.375
outer loop
vertex -100 70.1 33.3
vertex -103.3 67.9 28
vertex -110.5 18 60.9
endloop
endfacet
facet normal -0.372 0.492 0.787
outer loop
vertex -96.2 71 36.4
vertex -106.7 18.9 64
vertex -102.2 19.1 66
endloop
endfacet
facet normal -0.624 0.46 0.631
outer loop
vertex -96.2 71 36.4
vertex -110.5 18 60.9
vertex -106.7 18.9 64
endloop
endfacet
facet normal -0.624 0.46 0.631
outer loop
vertex -96.2 71 36.4
vertex -100 70.1 33.3
vertex -110.5 18 60.9
endloop
endfacet
facet normal -0.37 0.492 0.788
outer loop
vertex -91.6 71.1 38.5
vertex -96.2 71 36.4
vertex -102.2 19.1 66
endloop
endfacet
facet normal -0.078 0.479 0.874
outer loop
vertex -86.7 70.5 39.2
vertex -102.2 19.1 66
vertex -97.1 19.2 66.4
endloop
endfacet
facet normal -0.067 0.477 0.876
outer loop
vertex -86.7 70.5 39.2
vertex -91.6 71.1 38.5
vertex -102.2 19.1 66
endloop
endfacet
facet normal -0.979 0.203 -0.002
outer loop
vertex -119.8 -12.1 -1.1
vertex -114.3 15.1 52.2
vertex -103.3 67.9 28
endloop
endfacet
facet normal -0.979 0.202 -0.001
outer loop
vertex -114.4 13.9 -42.4
vertex -119.8 -12.1 -1.1
vertex -103.3 67.9 28
endloop
endfacet
facet normal -0.978 0.21 -0.007
outer loop
vertex -111.4 27.6 -51
vertex -114.4 13.9 -42.4
vertex -103.3 67.9 28
endloop
endfacet
facet normal 0.215 -0.839 -0.5
outer loop
vertex 107 -26.4 -54.8
vertex 96.3 -27.3 -57.9
vertex 99.2 -25.9 -59
endloop
endfacet
facet normal 0.205 -0.852 -0.481
outer loop
vertex 107 -26.4 -54.8
vertex 99.2 -25.9 -59
vertex 103.4 -25.4 -58.1
endloop
endfacet
facet normal 0.213 -0.845 -0.49
outer loop
vertex 108.8 -27.8 -51.6
vertex 96.3 -27.3 -57.9
vertex 107 -26.4 -54.8
endloop
endfacet
facet normal 0.237 -0.811 -0.535
outer loop
vertex 109.4 -29.8 -48.3
vertex 96.3 -27.3 -57.9
vertex 108.8 -27.8 -51.6
endloop
endfacet
facet normal 0.216 -0.832 -0.511
outer loop
vertex 108.8 -35.3 -39.6
vertex 96.3 -27.3 -57.9
vertex 109.4 -29.8 -48.3
endloop
endfacet
facet normal 0.208 -0.836 -0.507
outer loop
vertex 24 -59.8 -33.9
vertex 96.3 -27.3 -57.9
vertex 108.8 -35.3 -39.6
endloop
endfacet
facet normal 0.209 -0.839 -0.502
outer loop
vertex 104.5 -59.3 -1.3
vertex 24 -59.8 -33.9
vertex 108.8 -35.3 -39.6
endloop
endfacet
facet normal 0.726 -0.594 -0.347
outer loop
vertex 110.7 -31.3 -43.5
vertex 110.2 -34.6 -38.9
vertex 109.6 -35.1 -39.3
endloop
endfacet
facet normal 0.392 -0.731 -0.559
outer loop
vertex 110.7 -31.3 -43.5
vertex 109.6 -35.1 -39.3
vertex 108.8 -35.3 -39.6
endloop
endfacet
facet normal 0.633 -0.673 -0.382
outer loop
vertex 109.4 -29.8 -48.3
vertex 110.7 -31.3 -43.5
vertex 108.8 -35.3 -39.6
endloop
endfacet
facet normal 0.057 -0.687 -0.725
outer loop
vertex 96.3 -27.3 -57.9
vertex 95.7 -26.4 -58.8
vertex 99.2 -25.9 -59
endloop
endfacet
facet normal 0.903 -0.274 -0.33
outer loop
vertex 109.4 -29.8 -48.3
vertex 108.8 -27.8 -51.6
vertex 110.7 -31.3 -43.5
endloop
endfacet
facet normal 0.051 0.254 0.966
outer loop
vertex -97.3 18.1 66.7
vertex 96.7 -21.2 66.7
vertex 96.9 -20.1 66.4
endloop
endfacet
facet normal -0.067 -0.33 0.942
outer loop
vertex -97.3 18.1 66.7
vertex 96.5 -22.3 66.3
vertex 96.7 -21.2 66.7
endloop
endfacet
facet normal 0.051 0.254 0.966
outer loop
vertex -97.3 18.1 66.7
vertex 96.9 -20.1 66.4
vertex -97.1 19.2 66.4
endloop
endfacet
facet normal -0.138 -0.683 0.717
outer loop
vertex -97.6 17 66.3
vertex 96.3 -23.1 65.5
vertex 96.5 -22.3 66.3
endloop
endfacet
facet normal -0.066 -0.325 0.943
outer loop
vertex -97.6 17 66.3
vertex 96.5 -22.3 66.3
vertex -97.3 18.1 66.7
endloop
endfacet
facet normal -0.149 -0.735 0.662
outer loop
vertex -97.7 16.3 65.5
vertex 96.3 -23.1 65.5
vertex -97.6 17 66.3
endloop
endfacet
facet normal -0.18 -0.872 0.456
outer loop
vertex 60.3 8.4 55.7
vertex 84.6 1.5 52.1
vertex 85 3.3 55.7
endloop
endfacet
facet normal -0.174 -0.861 0.478
outer loop
vertex 60.3 8.4 55.7
vertex 59.8 6.5 52.1
vertex 84.6 1.5 52.1
endloop
endfacet
facet normal -0.784 0.591 -0.192
outer loop
vertex 85.7 1.9 56.3
vertex 85.2 0.1 52.8
vertex 84.2 -1 53.5
endloop
endfacet
facet normal -0.705 0.647 -0.292
outer loop
vertex 85.7 1.9 56.3
vertex 84.2 -1 53.5
vertex 84.4 0.8 57
endloop
endfacet
facet normal -0.927 -0.263 0.268
outer loop
vertex 85.7 1.9 56.3
vertex 84.6 1.5 52.1
vertex 85.2 0.1 52.8
endloop
endfacet
facet normal -0.903 -0.336 0.268
outer loop
vertex 85 3.3 55.7
vertex 84.6 1.5 52.1
vertex 85.7 1.9 56.3
endloop
endfacet
facet normal 0.76 -0.596 0.258
outer loop
vertex 59 7.3 56.3
vertex 58.7 5.4 52.8
vertex 59.8 6.5 52.1
endloop
endfacet
facet normal 0.691 -0.675 0.26
outer loop
vertex 59 7.3 56.3
vertex 59.8 6.5 52.1
vertex 60.3 8.4 55.7
endloop
endfacet
facet normal 0.931 0.282 -0.233
outer loop
vertex 59 7.3 56.3
vertex 59.3 4 53.5
vertex 58.7 5.4 52.8
endloop
endfacet
facet normal 0.916 0.305 -0.262
outer loop
vertex 59.7 5.8 57
vertex 59.3 4 53.5
vertex 59 7.3 56.3
endloop
endfacet
facet normal 0.176 0.867 -0.466
outer loop
vertex 84.4 0.8 57
vertex 59.3 4 53.5
vertex 59.7 5.8 57
endloop
endfacet
facet normal 0.175 0.871 -0.458
outer loop
vertex 84.4 0.8 57
vertex 84.2 -1 53.5
vertex 59.3 4 53.5
endloop
endfacet
facet normal -0.176 -0.869 0.462
outer loop
vertex 61.5 14.4 52.4
vertex 85.9 7.6 48.9
vertex 86.2 9.4 52.4
endloop
endfacet
facet normal -0.174 -0.865 0.47
outer loop
vertex 61.5 14.4 52.4
vertex 61 12.6 48.9
vertex 85.9 7.6 48.9
endloop
endfacet
facet normal -0.747 0.627 -0.219
outer loop
vertex 86.9 7.9 53.1
vertex 86.5 6.2 49.6
vertex 85.4 5.1 50.2
endloop
endfacet
facet normal -0.678 0.672 -0.298
outer loop
vertex 86.9 7.9 53.1
vertex 85.4 5.1 50.2
vertex 85.6 6.9 53.8
endloop
endfacet
facet normal -0.93 -0.278 0.241
outer loop
vertex 86.9 7.9 53.1
vertex 85.9 7.6 48.9
vertex 86.5 6.2 49.6
endloop
endfacet
facet normal -0.918 -0.316 0.241
outer loop
vertex 86.2 9.4 52.4
vertex 85.9 7.6 48.9
vertex 86.9 7.9 53.1
endloop
endfacet
facet normal 0.788 -0.572 0.227
outer loop
vertex 60.3 13.3 53.1
vertex 60 11.5 49.6
vertex 61 12.6 48.9
endloop
endfacet
facet normal 0.727 -0.647 0.229
outer loop
vertex 60.3 13.3 53.1
vertex 61 12.6 48.9
vertex 61.5 14.4 52.4
endloop
endfacet
facet normal 0.926 0.297 -0.232
outer loop
vertex 60.3 13.3 53.1
vertex 60.6 10.1 50.2
vertex 60 11.5 49.6
endloop
endfacet
facet normal 0.909 0.323 -0.263
outer loop
vertex 61 11.9 53.8
vertex 60.6 10.1 50.2
vertex 60.3 13.3 53.1
endloop
endfacet
facet normal 0.177 0.872 -0.456
outer loop
vertex 85.6 6.9 53.8
vertex 60.6 10.1 50.2
vertex 61 11.9 53.8
endloop
endfacet
facet normal 0.177 0.876 -0.448
outer loop
vertex 85.6 6.9 53.8
vertex 85.4 5.1 50.2
vertex 60.6 10.1 50.2
endloop
endfacet
facet normal -0.178 -0.874 0.452
outer loop
vertex 62.8 20.5 49.2
vertex 87.1 13.7 45.6
vertex 87.4 15.5 49.2
endloop
endfacet
facet normal -0.173 -0.866 0.47
outer loop
vertex 62.8 20.5 49.2
vertex 62.3 18.7 45.7
vertex 87.1 13.7 45.6
endloop
endfacet
facet normal -0.732 0.639 -0.238
outer loop
vertex 88.1 14 49.9
vertex 87.7 12.2 46.3
vertex 86.6 11.2 47
endloop
endfacet
facet normal -0.729 0.641 -0.242
outer loop
vertex 88.1 14 49.9
vertex 86.6 11.2 47
vertex 86.9 12.9 50.6
endloop
endfacet
facet normal -0.935 -0.264 0.236
outer loop
vertex 88.1 14 49.9
vertex 87.1 13.7 45.6
vertex 87.7 12.2 46.3
endloop
endfacet
facet normal -0.918 -0.318 0.236
outer loop
vertex 87.4 15.5 49.2
vertex 87.1 13.7 45.6
vertex 88.1 14 49.9
endloop
endfacet
facet normal 0.749 -0.615 0.245
outer loop
vertex 61.5 19.4 49.9
vertex 61.2 17.6 46.3
vertex 62.3 18.7 45.7
endloop
endfacet
facet normal 0.7 -0.671 0.245
outer loop
vertex 61.5 19.4 49.9
vertex 62.3 18.7 45.7
vertex 62.8 20.5 49.2
endloop
endfacet
facet normal 0.937 0.274 -0.215
outer loop
vertex 61.5 19.4 49.9
vertex 61.8 16.1 47
vertex 61.2 17.6 46.3
endloop
endfacet
facet normal 0.901 0.33 -0.282
outer loop
vertex 62.2 18 50.5
vertex 61.8 16.1 47
vertex 61.5 19.4 49.9
endloop
endfacet
facet normal 0.179 0.856 -0.485
outer loop
vertex 86.9 12.9 50.6
vertex 61.8 16.1 47
vertex 62.2 18 50.5
endloop
endfacet
facet normal 0.175 0.885 -0.432
outer loop
vertex 86.9 12.9 50.6
vertex 86.6 11.2 47
vertex 61.8 16.1 47
endloop
endfacet
facet normal -0.192 -0.896 0.4
outer loop
vertex 26 15.3 55.7
vertex 50.3 8.5 52.1
vertex 51 10 55.8
endloop
endfacet
facet normal -0.176 -0.871 0.46
outer loop
vertex 26 15.3 55.7
vertex 25.5 13.5 52.1
vertex 50.3 8.5 52.1
endloop
endfacet
facet normal -0.778 0.608 -0.157
outer loop
vertex 50.7 7.8 56.9
vertex 50.9 7 52.8
vertex 49.9 5.9 53.5
endloop
endfacet
facet normal -0.93 -0.244 0.275
outer loop
vertex 51 10 55.8
vertex 50.3 8.5 52.1
vertex 50.9 7 52.8
endloop
endfacet
facet normal -0.993 0.101 -0.068
outer loop
vertex 51 10 55.8
vertex 50.9 7 52.8
vertex 50.7 7.8 56.9
endloop
endfacet
facet normal 0.781 -0.576 0.24
outer loop
vertex 24.8 14.3 56.3
vertex 24.4 12.3 52.8
vertex 25.5 13.5 52.1
endloop
endfacet
facet normal 0.69 -0.681 0.245
outer loop
vertex 24.8 14.3 56.3
vertex 25.5 13.5 52.1
vertex 26 15.3 55.7
endloop
endfacet
facet normal 0.91 0.327 -0.256
outer loop
vertex 25.4 12.8 57
vertex 25.1 10.9 53.5
vertex 24.4 12.3 52.8
endloop
endfacet
facet normal 0.933 0.255 -0.253
outer loop
vertex 25.4 12.8 57
vertex 24.4 12.3 52.8
vertex 24.8 14.3 56.3
endloop
endfacet
facet normal 0.168 0.86 -0.481
outer loop
vertex 50.7 7.8 56.9
vertex 25.1 10.9 53.5
vertex 25.4 12.8 57
endloop
endfacet
facet normal 0.17 0.843 -0.511
outer loop
vertex 50.7 7.8 56.9
vertex 49.9 5.9 53.5
vertex 25.1 10.9 53.5
endloop
endfacet
facet normal -0.181 -0.878 0.442
outer loop
vertex 27.2 21.4 52.4
vertex 51.6 14.6 48.9
vertex 51.9 16.3 52.4
endloop
endfacet
facet normal -0.174 -0.865 0.47
outer loop
vertex 27.2 21.4 52.4
vertex 26.7 19.6 48.9
vertex 51.6 14.6 48.9
endloop
endfacet
facet normal -0.748 0.621 -0.234
outer loop
vertex 52.6 14.9 53.1
vertex 52.2 13.1 49.6
vertex 51.1 12 50.2
endloop
endfacet
facet normal -0.704 0.65 -0.286
outer loop
vertex 52.6 14.9 53.1
vertex 51.1 12 50.2
vertex 51.3 13.8 53.8
endloop
endfacet
facet normal -0.935 -0.261 0.241
outer loop
vertex 52.6 14.9 53.1
vertex 51.6 14.6 48.9
vertex 52.2 13.1 49.6
endloop
endfacet
facet normal -0.911 -0.335 0.241
outer loop
vertex 51.9 16.3 52.4
vertex 51.6 14.6 48.9
vertex 52.6 14.9 53.1
endloop
endfacet
facet normal 0.781 -0.576 0.24
outer loop
vertex 26 20.4 53.1
vertex 25.6 18.4 49.6
vertex 26.7 19.6 48.9
endloop
endfacet
facet normal 0.701 -0.67 0.244
outer loop
vertex 26 20.4 53.1
vertex 26.7 19.6 48.9
vertex 27.2 21.4 52.4
endloop
endfacet
facet normal 0.904 0.342 -0.256
outer loop
vertex 26.6 18.9 53.8
vertex 26.3 17 50.2
vertex 25.6 18.4 49.6
endloop
endfacet
facet normal 0.933 0.255 -0.253
outer loop
vertex 26.6 18.9 53.8
vertex 25.6 18.4 49.6
vertex 26 20.4 53.1
endloop
endfacet
facet normal 0.178 0.864 -0.471
outer loop
vertex 51.3 13.8 53.8
vertex 26.3 17 50.2
vertex 26.6 18.9 53.8
endloop
endfacet
facet normal 0.177 0.876 -0.448
outer loop
vertex 51.3 13.8 53.8
vertex 51.1 12 50.2
vertex 26.3 17 50.2
endloop
endfacet
facet normal -0.182 -0.883 0.432
outer loop
vertex 28.4 27.5 49.2
vertex 52.8 20.7 45.6
vertex 53.1 22.4 49.2
endloop
endfacet
facet normal -0.168 -0.858 0.485
outer loop
vertex 28.4 27.5 49.2
vertex 28 25.6 45.7
vertex 52.8 20.7 45.6
endloop
endfacet
facet normal -0.757 0.615 -0.223
outer loop
vertex 53.8 21 49.9
vertex 53.4 19.2 46.3
vertex 52.3 18.1 47
endloop
endfacet
facet normal -0.73 0.634 -0.256
outer loop
vertex 53.8 21 49.9
vertex 52.3 18.1 47
vertex 52.6 19.9 50.6
endloop
endfacet
facet normal -0.935 -0.264 0.236
outer loop
vertex 53.8 21 49.9
vertex 52.8 20.7 45.6
vertex 53.4 19.2 46.3
endloop
endfacet
facet normal -0.911 -0.338 0.235
outer loop
vertex 53.1 22.4 49.2
vertex 52.8 20.7 45.6
vertex 53.8 21 49.9
endloop
endfacet
facet normal 0.693 -0.664 0.281
outer loop
vertex 28.4 27.5 49.2
vertex 26.8 24.6 46.3
vertex 28 25.6 45.7
endloop
endfacet
facet normal 0.754 -0.623 0.207
outer loop
vertex 27.3 26.4 49.9
vertex 26.8 24.6 46.3
vertex 28.4 27.5 49.2
endloop
endfacet
facet normal 0.898 0.363 -0.248
outer loop
vertex 27.8 25 50.5
vertex 27.6 23.1 47
vertex 26.8 24.6 46.3
endloop
endfacet
facet normal 0.941 0.231 -0.246
outer loop
vertex 27.8 25 50.5
vertex 26.8 24.6 46.3
vertex 27.3 26.4 49.9
endloop
endfacet
facet normal 0.179 0.86 -0.477
outer loop
vertex 52.6 19.9 50.6
vertex 27.6 23.1 47
vertex 27.8 25 50.5
endloop
endfacet
facet normal 0.177 0.874 -0.452
outer loop
vertex 52.6 19.9 50.6
vertex 52.3 18.1 47
vertex 27.6 23.1 47
endloop
endfacet
facet normal -0.177 -0.872 0.456
outer loop
vertex 64 26.6 46
vertex 88.3 19.8 42.4
vertex 88.7 21.6 46
endloop
endfacet
facet normal -0.176 -0.871 0.46
outer loop
vertex 64 26.6 46
vertex 63.5 24.8 42.4
vertex 88.3 19.8 42.4
endloop
endfacet
facet normal -0.784 0.591 -0.192
outer loop
vertex 89.4 20.1 46.6
vertex 88.9 18.3 43.1
vertex 87.9 17.2 43.8
endloop
endfacet
facet normal -0.705 0.647 -0.292
outer loop
vertex 89.4 20.1 46.6
vertex 87.9 17.2 43.8
vertex 88.1 19 47.3
endloop
endfacet
facet normal -0.932 -0.251 0.262
outer loop
vertex 89.4 20.1 46.6
vertex 88.3 19.8 42.4
vertex 88.9 18.3 43.1
endloop
endfacet
facet normal -0.911 -0.32 0.261
outer loop
vertex 88.7 21.6 46
vertex 88.3 19.8 42.4
vertex 89.4 20.1 46.6
endloop
endfacet
facet normal 0.759 -0.603 0.245
outer loop
vertex 62.7 25.5 46.6
vertex 62.4 23.7 43.1
vertex 63.5 24.8 42.4
endloop
endfacet
facet normal 0.69 -0.681 0.245
outer loop
vertex 62.7 25.5 46.6
vertex 63.5 24.8 42.4
vertex 64 26.6 46
endloop
endfacet
facet normal 0.937 0.272 -0.22
outer loop
vertex 62.7 25.5 46.6
vertex 63 22.2 43.8
vertex 62.4 23.7 43.1
endloop
endfacet
facet normal 0.908 0.316 -0.275
outer loop
vertex 63.4 24.1 47.3
vertex 63 22.2 43.8
vertex 62.7 25.5 46.6
endloop
endfacet
facet normal 0.177 0.856 -0.485
outer loop
vertex 88.1 19 47.3
vertex 63 22.2 43.8
vertex 63.4 24.1 47.3
endloop
endfacet
facet normal 0.175 0.871 -0.458
outer loop
vertex 88.1 19 47.3
vertex 87.9 17.2 43.8
vertex 63 22.2 43.8
endloop
endfacet
facet normal -0.215 -0.879 0.426
outer loop
vertex 56.2 39.9 40
vertex 64.4 36.2 36.5
vertex 65 37.8 40.1
endloop
endfacet
facet normal -0.152 -0.836 0.527
outer loop
vertex 56.2 39.9 40
vertex 54.3 38.1 36.6
vertex 64.4 36.2 36.5
endloop
endfacet
facet normal 0.088 -0.9 0.427
outer loop
vertex 54.2 39.8 40.2
vertex 54.3 38.1 36.6
vertex 56.2 39.9 40
endloop
endfacet
facet normal 0.636 -0.691 0.344
outer loop
vertex 54.2 39.8 40.2
vertex 52.4 36.8 37.5
vertex 54.3 38.1 36.6
endloop
endfacet
facet normal 0.768 -0.617 0.173
outer loop
vertex 52.3 37.8 41.5
vertex 52.4 36.8 37.5
vertex 54.2 39.8 40.2
endloop
endfacet
facet normal 0.979 -0.192 0.072
outer loop
vertex 52.3 37.8 41.5
vertex 52 35.1 38.4
vertex 52.4 36.8 37.5
endloop
endfacet
facet normal 0.858 0.435 -0.273
outer loop
vertex 53.5 34.9 42.8
vertex 53.4 32.9 39.3
vertex 52 35.1 38.4
endloop
endfacet
facet normal 0.921 0.245 -0.303
outer loop
vertex 53.5 34.9 42.8
vertex 52 35.1 38.4
vertex 52.3 37.8 41.5
endloop
endfacet
facet normal 0.185 0.851 -0.492
outer loop
vertex 63.9 32.7 42.9
vertex 53.4 32.9 39.3
vertex 53.5 34.9 42.8
endloop
endfacet
facet normal 0.166 0.884 -0.436
outer loop
vertex 63.9 32.7 42.9
vertex 63.5 31 39.3
vertex 53.4 32.9 39.3
endloop
endfacet
facet normal -0.628 0.728 -0.274
outer loop
vertex 63.9 32.7 42.9
vertex 65.4 32.3 38.4
vertex 63.5 31 39.3
endloop
endfacet
facet normal -0.76 0.575 -0.304
outer loop
vertex 66.2 35 41.5
vertex 65.4 32.3 38.4
vertex 63.9 32.7 42.9
endloop
endfacet
facet normal -0.97 0.237 0.044
outer loop
vertex 66.2 35 41.5
vertex 65.8 34.1 37.5
vertex 65.4 32.3 38.4
endloop
endfacet
facet normal -0.851 -0.412 0.325
outer loop
vertex 65 37.8 40.1
vertex 64.4 36.2 36.5
vertex 65.8 34.1 37.5
endloop
endfacet
facet normal -0.934 -0.318 0.165
outer loop
vertex 65 37.8 40.1
vertex 65.8 34.1 37.5
vertex 66.2 35 41.5
endloop
endfacet
facet normal -0.179 -0.872 0.456
outer loop
vertex 29.6 33.6 46
vertex 54 26.7 42.4
vertex 54.4 28.5 46
endloop
endfacet
facet normal -0.175 -0.865 0.471
outer loop
vertex 29.6 33.6 46
vertex 29.3 31.7 42.4
vertex 54 26.7 42.4
endloop
endfacet
facet normal -0.784 0.591 -0.192
outer loop
vertex 55.1 27.1 46.6
vertex 54.6 25.3 43.1
vertex 53.6 24.2 43.8
endloop
endfacet
facet normal -0.705 0.647 -0.292
outer loop
vertex 55.1 27.1 46.6
vertex 53.6 24.2 43.8
vertex 53.8 26 47.3
endloop
endfacet
facet normal -0.927 -0.263 0.268
outer loop
vertex 55.1 27.1 46.6
vertex 54 26.7 42.4
vertex 54.6 25.3 43.1
endloop
endfacet
facet normal -0.903 -0.336 0.268
outer loop
vertex 54.4 28.5 46
vertex 54 26.7 42.4
vertex 55.1 27.1 46.6
endloop
endfacet
facet normal 0.706 -0.649 0.284
outer loop
vertex 29.6 33.6 46
vertex 28.1 30.7 43.1
vertex 29.3 31.7 42.4
endloop
endfacet
facet normal 0.748 -0.621 0.234
outer loop
vertex 28.5 32.5 46.6
vertex 28.1 30.7 43.1
vertex 29.6 33.6 46
endloop
endfacet
facet normal 0.917 0.312 -0.248
outer loop
vertex 29.1 31.1 47.3
vertex 28.8 29.2 43.8
vertex 28.1 30.7 43.1
endloop
endfacet
facet normal 0.929 0.275 -0.247
outer loop
vertex 29.1 31.1 47.3
vertex 28.1 30.7 43.1
vertex 28.5 32.5 46.6
endloop
endfacet
facet normal 0.177 0.858 -0.481
outer loop
vertex 53.8 26 47.3
vertex 28.8 29.2 43.8
vertex 29.1 31.1 47.3
endloop
endfacet
facet normal 0.176 0.871 -0.458
outer loop
vertex 53.8 26 47.3
vertex 53.6 24.2 43.8
vertex 28.8 29.2 43.8
endloop
endfacet
facet normal -0.194 -0.899 0.393
outer loop
vertex -8.3 22.3 55.7
vertex 15.9 15.5 52.1
vertex 16.9 16.9 55.8
endloop
endfacet
facet normal -0.171 -0.861 0.478
outer loop
vertex -8.3 22.3 55.7
vertex -8.8 20.4 52.1
vertex 15.9 15.5 52.1
endloop
endfacet
facet normal -0.781 0.6 -0.174
outer loop
vertex 16.2 14.7 57
vertex 16.7 14.1 52.7
vertex 15.6 12.9 53.5
endloop
endfacet
facet normal -0.963 0.228 -0.144
outer loop
vertex 16.9 16.9 55.8
vertex 16.7 14.1 52.7
vertex 16.2 14.7 57
endloop
endfacet
facet normal -0.867 -0.34 0.363
outer loop
vertex 16.9 16.9 55.8
vertex 15.9 15.5 52.1
vertex 16.7 14.1 52.7
endloop
endfacet
facet normal 0.759 -0.605 0.242
outer loop
vertex -9.5 21.2 56.3
vertex -9.9 19.3 52.8
vertex -8.8 20.4 52.1
endloop
endfacet
facet normal 0.719 -0.651 0.244
outer loop
vertex -9.5 21.2 56.3
vertex -8.8 20.4 52.1
vertex -8.3 22.3 55.7
endloop
endfacet
facet normal 0.91 0.331 -0.248
outer loop
vertex -8.9 19.7 57
vertex -9.2 17.9 53.5
vertex -9.9 19.3 52.8
endloop
endfacet
facet normal 0.934 0.258 -0.247
outer loop
vertex -8.9 19.7 57
vertex -9.9 19.3 52.8
vertex -9.5 21.2 56.3
endloop
endfacet
facet normal 0.173 0.87 -0.462
outer loop
vertex 16.2 14.7 57
vertex -9.2 17.9 53.5
vertex -8.9 19.7 57
endloop
endfacet
facet normal 0.174 0.863 -0.474
outer loop
vertex 16.2 14.7 57
vertex 15.6 12.9 53.5
vertex -9.2 17.9 53.5
endloop
endfacet
facet normal -0.174 -0.865 0.47
outer loop
vertex -7.1 28.3 52.4
vertex 17.2 21.5 48.9
vertex 17.7 23.3 52.4
endloop
endfacet
facet normal -0.174 -0.865 0.47
outer loop
vertex -7.1 28.3 52.4
vertex -7.6 26.5 48.9
vertex 17.2 21.5 48.9
endloop
endfacet
facet normal -0.756 0.615 -0.221
outer loop
vertex 18.2 21.8 53.2
vertex 17.9 20.1 49.5
vertex 16.8 19 50.2
endloop
endfacet
facet normal -0.694 0.659 -0.291
outer loop
vertex 18.2 21.8 53.2
vertex 16.8 19 50.2
vertex 17 20.8 53.8
endloop
endfacet
facet normal -0.899 -0.323 0.295
outer loop
vertex 17.7 23.3 52.4
vertex 17.2 21.5 48.9
vertex 17.9 20.1 49.5
endloop
endfacet
facet normal -0.958 -0.223 0.18
outer loop
vertex 17.7 23.3 52.4
vertex 17.9 20.1 49.5
vertex 18.2 21.8 53.2
endloop
endfacet
facet normal 0.759 -0.605 0.242
outer loop
vertex -8.3 27.3 53.1
vertex -8.7 25.4 49.6
vertex -7.6 26.5 48.9
endloop
endfacet
facet normal 0.701 -0.67 0.244
outer loop
vertex -8.3 27.3 53.1
vertex -7.6 26.5 48.9
vertex -7.1 28.3 52.4
endloop
endfacet
facet normal 0.912 0.326 -0.248
outer loop
vertex -7.7 25.8 53.8
vertex -8 23.9 50.2
vertex -8.7 25.4 49.6
endloop
endfacet
facet normal 0.934 0.258 -0.247
outer loop
vertex -7.7 25.8 53.8
vertex -8.7 25.4 49.6
vertex -8.3 27.3 53.1
endloop
endfacet
facet normal 0.175 0.865 -0.471
outer loop
vertex 17 20.8 53.8
vertex -8 23.9 50.2
vertex -7.7 25.8 53.8
endloop
endfacet
facet normal 0.173 0.877 -0.448
outer loop
vertex 17 20.8 53.8
vertex 16.8 19 50.2
vertex -8 23.9 50.2
endloop
endfacet
facet normal -0.185 -0.892 0.412
outer loop
vertex -43.2 29.2 55.7
vertex -18.4 22.4 52.1
vertex -17.4 23.9 55.8
endloop
endfacet
facet normal -0.179 -0.882 0.436
outer loop
vertex -43.2 29.2 55.7
vertex -43.1 27.4 52.1
vertex -18.4 22.4 52.1
endloop
endfacet
facet normal -0.783 0.593 -0.188
outer loop
vertex -18.1 21.7 57
vertex -17.6 21 52.7
vertex -18.7 19.8 53.5
endloop
endfacet
facet normal -0.963 0.225 -0.149
outer loop
vertex -17.4 23.9 55.8
vertex -17.6 21 52.7
vertex -18.1 21.7 57
endloop
endfacet
facet normal -0.866 -0.336 0.37
outer loop
vertex -17.4 23.9 55.8
vertex -18.4 22.4 52.1
vertex -17.6 21 52.7
endloop
endfacet
facet normal 0.763 -0.569 0.306
outer loop
vertex -43.2 29.2 55.7
vertex -44.2 26.3 52.8
vertex -43.1 27.4 52.1
endloop
endfacet
facet normal 0.939 0.292 -0.18
outer loop
vertex -43.6 26.9 56.9
vertex -43.6 24.8 53.5
vertex -44.2 26.3 52.8
endloop
endfacet
facet normal 0.968 -0.225 -0.109
outer loop
vertex -43.6 26.9 56.9
vertex -44.2 26.3 52.8
vertex -43.2 29.2 55.7
endloop
endfacet
facet normal 0.173 0.838 -0.518
outer loop
vertex -18.1 21.7 57
vertex -43.6 24.8 53.5
vertex -43.6 26.9 56.9
endloop
endfacet
facet normal 0.171 0.853 -0.493
outer loop
vertex -18.1 21.7 57
vertex -18.7 19.8 53.5
vertex -43.6 24.8 53.5
endloop
endfacet
facet normal -0.18 -0.875 0.45
outer loop
vertex -41.4 35.3 52.4
vertex -17.1 28.5 48.9
vertex -16.6 30.2 52.4
endloop
endfacet
facet normal -0.174 -0.865 0.47
outer loop
vertex -41.4 35.3 52.4
vertex -41.9 33.5 48.9
vertex -17.1 28.5 48.9
endloop
endfacet
facet normal -0.777 0.598 -0.196
outer loop
vertex -16.1 28.7 53.2
vertex -16.4 27.1 49.5
vertex -17.5 25.9 50.2
endloop
endfacet
facet normal -0.694 0.659 -0.291
outer loop
vertex -16.1 28.7 53.2
vertex -17.5 25.9 50.2
vertex -17.3 27.7 53.8
endloop
endfacet
facet normal -0.9 -0.327 0.287
outer loop
vertex -16.6 30.2 52.4
vertex -17.1 28.5 48.9
vertex -16.4 27.1 49.5
endloop
endfacet
facet normal -0.958 -0.226 0.175
outer loop
vertex -16.6 30.2 52.4
vertex -16.4 27.1 49.5
vertex -16.1 28.7 53.2
endloop
endfacet
facet normal 0.757 -0.612 0.228
outer loop
vertex -42.6 34.2 53.1
vertex -43 32.4 49.6
vertex -41.9 33.5 48.9
endloop
endfacet
facet normal 0.727 -0.647 0.229
outer loop
vertex -42.6 34.2 53.1
vertex -41.9 33.5 48.9
vertex -41.4 35.3 52.4
endloop
endfacet
facet normal 0.91 0.318 -0.267
outer loop
vertex -42.6 34.2 53.1
vertex -42.3 30.9 50.2
vertex -43 32.4 49.6
endloop
endfacet
facet normal 0.931 0.285 -0.228
outer loop
vertex -42 32.8 53.8
vertex -42.3 30.9 50.2
vertex -42.6 34.2 53.1
endloop
endfacet
facet normal 0.178 0.864 -0.471
outer loop
vertex -17.3 27.7 53.8
vertex -42.3 30.9 50.2
vertex -42 32.8 53.8
endloop
endfacet
facet normal 0.177 0.876 -0.448
outer loop
vertex -17.3 27.7 53.8
vertex -17.5 25.9 50.2
vertex -42.3 30.9 50.2
endloop
endfacet
facet normal -0.178 -0.874 0.452
outer loop
vertex -5.8 34.4 49.2
vertex 18.5 27.6 45.6
vertex 18.8 29.4 49.2
endloop
endfacet
facet normal -0.173 -0.866 0.47
outer loop
vertex -5.8 34.4 49.2
vertex -6.3 32.6 45.7
vertex 18.5 27.6 45.6
endloop
endfacet
facet normal -0.732 0.639 -0.238
outer loop
vertex 19.5 27.9 49.9
vertex 19.1 26.1 46.3
vertex 18 25.1 47
endloop
endfacet
facet normal -0.704 0.657 -0.27
outer loop
vertex 19.5 27.9 49.9
vertex 18 25.1 47
vertex 18.3 26.9 50.6
endloop
endfacet
facet normal -0.935 -0.264 0.236
outer loop
vertex 19.5 27.9 49.9
vertex 18.5 27.6 45.6
vertex 19.1 26.1 46.3
endloop
endfacet
facet normal -0.918 -0.318 0.236
outer loop
vertex 18.8 29.4 49.2
vertex 18.5 27.6 45.6
vertex 19.5 27.9 49.9
endloop
endfacet
facet normal 0.749 -0.615 0.245
outer loop
vertex -7.1 33.3 49.9
vertex -7.4 31.5 46.3
vertex -6.3 32.6 45.7
endloop
endfacet
facet normal 0.7 -0.671 0.245
outer loop
vertex -7.1 33.3 49.9
vertex -6.3 32.6 45.7
vertex -5.8 34.4 49.2
endloop
endfacet
facet normal 0.931 0.288 -0.222
outer loop
vertex -7.1 33.3 49.9
vertex -6.8 30.1 47
vertex -7.4 31.5 46.3
endloop
endfacet
facet normal 0.902 0.333 -0.275
outer loop
vertex -6.4 31.9 50.5
vertex -6.8 30.1 47
vertex -7.1 33.3 49.9
endloop
endfacet
facet normal 0.177 0.867 -0.466
outer loop
vertex 18.3 26.9 50.6
vertex -6.8 30.1 47
vertex -6.4 31.9 50.5
endloop
endfacet
facet normal 0.176 0.874 -0.452
outer loop
vertex 18.3 26.9 50.6
vertex 18 25.1 47
vertex -6.8 30.1 47
endloop
endfacet
facet normal -0.182 -0.879 0.44
outer loop
vertex -40.1 41.4 49.2
vertex -15.9 34.6 45.6
vertex -15.4 36.3 49.2
endloop
endfacet
facet normal -0.168 -0.856 0.489
outer loop
vertex -40.1 41.4 49.2
vertex -40.6 39.5 45.7
vertex -15.9 34.6 45.6
endloop
endfacet
facet normal -0.73 0.634 -0.256
outer loop
vertex -16 33.8 50.6
vertex -15.1 33.1 46.3
vertex -16.3 32 47
endloop
endfacet
facet normal -0.73 0.634 -0.256
outer loop
vertex -14.8 34.9 49.9
vertex -15.1 33.1 46.3
vertex -16 33.8 50.6
endloop
endfacet
facet normal -0.894 -0.343 0.286
outer loop
vertex -15.4 36.3 49.2
vertex -15.9 34.6 45.6
vertex -15.1 33.1 46.3
endloop
endfacet
facet normal -0.931 -0.288 0.222
outer loop
vertex -15.4 36.3 49.2
vertex -15.1 33.1 46.3
vertex -14.8 34.9 49.9
endloop
endfacet
facet normal 0.723 -0.64 0.26
outer loop
vertex -41.4 40.3 49.9
vertex -41.7 38.5 46.3
vertex -40.6 39.5 45.7
endloop
endfacet
facet normal 0.701 -0.664 0.26
outer loop
vertex -41.4 40.3 49.9
vertex -40.6 39.5 45.7
vertex -40.1 41.4 49.2
endloop
endfacet
facet normal 0.937 0.274 -0.215
outer loop
vertex -41.4 40.3 49.9
vertex -41.1 37 47
vertex -41.7 38.5 46.3
endloop
endfacet
facet normal 0.901 0.33 -0.282
outer loop
vertex -40.7 38.9 50.5
vertex -41.1 37 47
vertex -41.4 40.3 49.9
endloop
endfacet
facet normal 0.179 0.856 -0.485
outer loop
vertex -16 33.8 50.6
vertex -41.1 37 47
vertex -40.7 38.9 50.5
endloop
endfacet
facet normal 0.176 0.874 -0.452
outer loop
vertex -16 33.8 50.6
vertex -16.3 32 47
vertex -41.1 37 47
endloop
endfacet
facet normal -0.18 -0.872 0.456
outer loop
vertex -76.9 36.2 55.7
vertex -52.6 29.3 52.1
vertex -52.2 31.1 55.7
endloop
endfacet
facet normal -0.174 -0.861 0.478
outer loop
vertex -76.9 36.2 55.7
vertex -77.4 34.3 52.1
vertex -52.6 29.3 52.1
endloop
endfacet
facet normal -0.784 0.591 -0.192
outer loop
vertex -51.5 29.7 56.3
vertex -52 27.9 52.8
vertex -53 26.8 53.5
endloop
endfacet
facet normal -0.705 0.647 -0.292
outer loop
vertex -51.5 29.7 56.3
vertex -53 26.8 53.5
vertex -52.8 28.6 57
endloop
endfacet
facet normal -0.927 -0.263 0.268
outer loop
vertex -51.5 29.7 56.3
vertex -52.6 29.3 52.1
vertex -52 27.9 52.8
endloop
endfacet
facet normal -0.903 -0.336 0.268
outer loop
vertex -52.2 31.1 55.7
vertex -52.6 29.3 52.1
vertex -51.5 29.7 56.3
endloop
endfacet
facet normal 0.735 -0.627 0.259
outer loop
vertex -78.2 35.1 56.3
vertex -78.5 33.3 52.8
vertex -77.4 34.3 52.1
endloop
endfacet
facet normal 0.691 -0.675 0.26
outer loop
vertex -78.2 35.1 56.3
vertex -77.4 34.3 52.1
vertex -76.9 36.2 55.7
endloop
endfacet
facet normal 0.937 0.272 -0.22
outer loop
vertex -78.2 35.1 56.3
vertex -77.9 31.8 53.5
vertex -78.5 33.3 52.8
endloop
endfacet
facet normal 0.916 0.305 -0.262
outer loop
vertex -77.5 33.6 57
vertex -77.9 31.8 53.5
vertex -78.2 35.1 56.3
endloop
endfacet
facet normal 0.176 0.867 -0.466
outer loop
vertex -52.8 28.6 57
vertex -77.9 31.8 53.5
vertex -77.5 33.6 57
endloop
endfacet
facet normal 0.175 0.871 -0.458
outer loop
vertex -52.8 28.6 57
vertex -53 26.8 53.5
vertex -77.9 31.8 53.5
endloop
endfacet
facet normal -0.179 -0.866 0.466
outer loop
vertex -75.7 42.3 52.4
vertex -51.4 35.4 48.9
vertex -51 37.2 52.4
endloop
endfacet
facet normal -0.172 -0.855 0.489
outer loop
vertex -75.7 42.3 52.4
vertex -76.2 40.4 48.9
vertex -51.4 35.4 48.9
endloop
endfacet
facet normal -0.748 0.621 -0.234
outer loop
vertex -50.3 35.8 53.1
vertex -50.7 34 49.6
vertex -51.8 32.9 50.2
endloop
endfacet
facet normal -0.704 0.65 -0.286
outer loop
vertex -50.3 35.8 53.1
vertex -51.8 32.9 50.2
vertex -51.6 34.7 53.8
endloop
endfacet
facet normal -0.909 -0.32 0.268
outer loop
vertex -50.3 35.8 53.1
vertex -51.4 35.4 48.9
vertex -50.7 34 49.6
endloop
endfacet
facet normal -0.909 -0.32 0.268
outer loop
vertex -51 37.2 52.4
vertex -51.4 35.4 48.9
vertex -50.3 35.8 53.1
endloop
endfacet
facet normal 0.759 -0.605 0.242
outer loop
vertex -76.9 41.2 53.1
vertex -77.3 39.3 49.6
vertex -76.2 40.4 48.9
endloop
endfacet
facet normal 0.729 -0.64 0.243
outer loop
vertex -76.9 41.2 53.1
vertex -76.2 40.4 48.9
vertex -75.7 42.3 52.4
endloop
endfacet
facet normal 0.901 0.33 -0.282
outer loop
vertex -76.9 41.2 53.1
vertex -76.6 37.9 50.2
vertex -77.3 39.3 49.6
endloop
endfacet
facet normal 0.937 0.274 -0.215
outer loop
vertex -76.3 39.7 53.8
vertex -76.6 37.9 50.2
vertex -76.9 41.2 53.1
endloop
endfacet
facet normal 0.177 0.874 -0.452
outer loop
vertex -51.6 34.7 53.8
vertex -76.6 37.9 50.2
vertex -76.3 39.7 53.8
endloop
endfacet
facet normal 0.177 0.876 -0.448
outer loop
vertex -51.6 34.7 53.8
vertex -51.8 32.9 50.2
vertex -76.6 37.9 50.2
endloop
endfacet
facet normal -0.178 -0.874 0.452
outer loop
vertex -74.4 48.3 49.2
vertex -50.1 41.5 45.6
vertex -49.8 43.3 49.2
endloop
endfacet
facet normal -0.173 -0.866 0.47
outer loop
vertex -74.4 48.3 49.2
vertex -74.9 46.5 45.7
vertex -50.1 41.5 45.6
endloop
endfacet
facet normal -0.732 0.639 -0.238
outer loop
vertex -49.1 41.8 49.9
vertex -49.5 40 46.3
vertex -50.6 39 47
endloop
endfacet
facet normal -0.704 0.657 -0.27
outer loop
vertex -49.1 41.8 49.9
vertex -50.6 39 47
vertex -50.3 40.8 50.6
endloop
endfacet
facet normal -0.935 -0.264 0.236
outer loop
vertex -49.1 41.8 49.9
vertex -50.1 41.5 45.6
vertex -49.5 40 46.3
endloop
endfacet
facet normal -0.918 -0.318 0.236
outer loop
vertex -49.8 43.3 49.2
vertex -50.1 41.5 45.6
vertex -49.1 41.8 49.9
endloop
endfacet
facet normal 0.749 -0.615 0.245
outer loop
vertex -75.7 47.2 49.9
vertex -76 45.4 46.3
vertex -74.9 46.5 45.7
endloop
endfacet
facet normal 0.7 -0.671 0.245
outer loop
vertex -75.7 47.2 49.9
vertex -74.9 46.5 45.7
vertex -74.4 48.3 49.2
endloop
endfacet
facet normal 0.931 0.288 -0.222
outer loop
vertex -75.7 47.2 49.9
vertex -75.4 44 47
vertex -76 45.4 46.3
endloop
endfacet
facet normal 0.902 0.333 -0.275
outer loop
vertex -75 45.8 50.5
vertex -75.4 44 47
vertex -75.7 47.2 49.9
endloop
endfacet
facet normal 0.177 0.867 -0.466
outer loop
vertex -50.3 40.8 50.6
vertex -75.4 44 47
vertex -75 45.8 50.5
endloop
endfacet
facet normal 0.176 0.874 -0.452
outer loop
vertex -50.3 40.8 50.6
vertex -50.6 39 47
vertex -75.4 44 47
endloop
endfacet
facet normal -0.172 -0.851 0.496
outer loop
vertex -3.9 40.5 45.9
vertex 19.7 33.7 42.4
vertex 19.4 35.8 45.9
endloop
endfacet
facet normal -0.172 -0.851 0.496
outer loop
vertex -3.9 40.5 45.9
vertex -5.1 38.7 42.4
vertex 19.7 33.7 42.4
endloop
endfacet
facet normal -0.758 0.624 -0.191
outer loop
vertex 19.9 33 47.3
vertex 20.3 32.2 43.1
vertex 19.3 31.2 43.8
endloop
endfacet
facet normal -0.927 -0.234 0.293
outer loop
vertex 20.6 34.9 46.2
vertex 19.7 33.7 42.4
vertex 20.3 32.2 43.1
endloop
endfacet
facet normal -0.953 0.269 -0.142
outer loop
vertex 20.6 34.9 46.2
vertex 20.3 32.2 43.1
vertex 19.9 33 47.3
endloop
endfacet
facet normal -0.615 -0.698 0.366
outer loop
vertex 19.4 35.8 45.9
vertex 19.7 33.7 42.4
vertex 20.6 34.9 46.2
endloop
endfacet
facet normal 0.132 -0.899 0.417
outer loop
vertex -4.9 40.4 46
vertex -5.1 38.7 42.4
vertex -3.9 40.5 45.9
endloop
endfacet
facet normal 0.759 -0.603 0.245
outer loop
vertex -5.9 39.4 46.6
vertex -6.2 37.6 43.1
vertex -5.1 38.7 42.4
endloop
endfacet
facet normal 0.755 -0.608 0.245
outer loop
vertex -5.9 39.4 46.6
vertex -5.1 38.7 42.4
vertex -4.9 40.4 46
endloop
endfacet
facet normal 0.937 0.272 -0.22
outer loop
vertex -5.9 39.4 46.6
vertex -5.6 36.1 43.8
vertex -6.2 37.6 43.1
endloop
endfacet
facet normal 0.908 0.316 -0.275
outer loop
vertex -5.2 38 47.3
vertex -5.6 36.1 43.8
vertex -5.9 39.4 46.6
endloop
endfacet
facet normal 0.171 0.858 -0.485
outer loop
vertex 19.9 33 47.3
vertex -5.6 36.1 43.8
vertex -5.2 38 47.3
endloop
endfacet
facet normal 0.17 0.864 -0.474
outer loop
vertex 19.9 33 47.3
vertex 19.3 31.2 43.8
vertex -5.6 36.1 43.8
endloop
endfacet
facet normal -0.17 -0.86 0.482
outer loop
vertex -38.9 47.5 46
vertex -14.7 40.7 42.4
vertex -14.9 42.7 45.9
endloop
endfacet
facet normal -0.171 -0.861 0.478
outer loop
vertex -38.9 47.5 46
vertex -39.4 45.6 42.4
vertex -14.7 40.7 42.4
endloop
endfacet
facet normal -0.729 0.639 -0.245
outer loop
vertex -14.7 39.9 47.3
vertex -13.9 39.2 43.1
vertex -15.1 38.1 43.8
endloop
endfacet
facet normal -0.759 0.603 -0.245
outer loop
vertex -13.6 41 46.6
vertex -13.9 39.2 43.1
vertex -14.7 39.9 47.3
endloop
endfacet
facet normal -0.891 -0.33 0.311
outer loop
vertex -14 42.2 46
vertex -14.7 40.7 42.4
vertex -13.9 39.2 43.1
endloop
endfacet
facet normal -0.956 -0.221 0.195
outer loop
vertex -14 42.2 46
vertex -13.9 39.2 43.1
vertex -13.6 41 46.6
endloop
endfacet
facet normal -0.477 -0.775 0.415
outer loop
vertex -14.9 42.7 45.9
vertex -14.7 40.7 42.4
vertex -14 42.2 46
endloop
endfacet
facet normal 0.735 -0.627 0.259
outer loop
vertex -40.2 46.4 46.6
vertex -40.5 44.6 43.1
vertex -39.4 45.6 42.4
endloop
endfacet
facet normal 0.691 -0.675 0.26
outer loop
vertex -40.2 46.4 46.6
vertex -39.4 45.6 42.4
vertex -38.9 47.5 46
endloop
endfacet
facet normal 0.937 0.272 -0.22
outer loop
vertex -40.2 46.4 46.6
vertex -39.9 43.1 43.8
vertex -40.5 44.6 43.1
endloop
endfacet
facet normal 0.916 0.305 -0.262
outer loop
vertex -39.5 44.9 47.3
vertex -39.9 43.1 43.8
vertex -40.2 46.4 46.6
endloop
endfacet
facet normal 0.175 0.867 -0.466
outer loop
vertex -14.7 39.9 47.3
vertex -39.9 43.1 43.8
vertex -39.5 44.9 47.3
endloop
endfacet
facet normal 0.175 0.867 -0.466
outer loop
vertex -14.7 39.9 47.3
vertex -15.1 38.1 43.8
vertex -39.9 43.1 43.8
endloop
endfacet
facet normal -0.177 -0.872 0.456
outer loop
vertex -73.2 54.4 46
vertex -48.9 47.6 42.4
vertex -48.5 49.4 46
endloop
endfacet
facet normal -0.176 -0.871 0.46
outer loop
vertex -73.2 54.4 46
vertex -73.7 52.6 42.4
vertex -48.9 47.6 42.4
endloop
endfacet
facet normal -0.761 0.615 -0.208
outer loop
vertex -47.8 47.9 46.6
vertex -48.3 46.1 43.1
vertex -49.3 45.1 43.8
endloop
endfacet
facet normal -0.703 0.654 -0.278
outer loop
vertex -47.8 47.9 46.6
vertex -49.3 45.1 43.8
vertex -49.1 46.8 47.3
endloop
endfacet
facet normal -0.932 -0.251 0.262
outer loop
vertex -47.8 47.9 46.6
vertex -48.9 47.6 42.4
vertex -48.3 46.1 43.1
endloop
endfacet
facet normal -0.911 -0.32 0.261
outer loop
vertex -48.5 49.4 46
vertex -48.9 47.6 42.4
vertex -47.8 47.9 46.6
endloop
endfacet
facet normal 0.759 -0.603 0.245
outer loop
vertex -74.5 53.3 46.6
vertex -74.8 51.5 43.1
vertex -73.7 52.6 42.4
endloop
endfacet
facet normal 0.69 -0.681 0.245
outer loop
vertex -74.5 53.3 46.6
vertex -73.7 52.6 42.4
vertex -73.2 54.4 46
endloop
endfacet
facet normal 0.937 0.272 -0.22
outer loop
vertex -74.5 53.3 46.6
vertex -74.2 50 43.8
vertex -74.8 51.5 43.1
endloop
endfacet
facet normal 0.908 0.316 -0.275
outer loop
vertex -73.8 51.9 47.3
vertex -74.2 50 43.8
vertex -74.5 53.3 46.6
endloop
endfacet
facet normal 0.177 0.856 -0.485
outer loop
vertex -49.1 46.8 47.3
vertex -74.2 50 43.8
vertex -73.8 51.9 47.3
endloop
endfacet
facet normal 0.174 0.882 -0.438
outer loop
vertex -49.1 46.8 47.3
vertex -49.3 45.1 43.8
vertex -74.2 50 43.8
endloop
endfacet
facet normal -0.173 -0.843 0.509
outer loop
vertex -43.5 60.2 40
vertex -35.3 56.4 36.5
vertex -36.2 58.7 40
endloop
endfacet
facet normal -0.16 -0.833 0.53
outer loop
vertex -43.5 60.2 40
vertex -45.4 58.4 36.6
vertex -35.3 56.4 36.5
endloop
endfacet
facet normal 0.131 -0.905 0.406
outer loop
vertex -45.5 60 40.2
vertex -45.4 58.4 36.6
vertex -43.5 60.2 40
endloop
endfacet
facet normal 0.656 -0.683 0.322
outer loop
vertex -45.5 60 40.2
vertex -47.3 57 37.5
vertex -45.4 58.4 36.6
endloop
endfacet
facet normal 0.687 -0.669 0.285
outer loop
vertex -47 58.8 41
vertex -47.3 57 37.5
vertex -45.5 60 40.2
endloop
endfacet
facet normal 0.974 -0.226 0.005
outer loop
vertex -47.3 57.1 41.9
vertex -47.7 55.3 38.4
vertex -47.3 57 37.5
endloop
endfacet
facet normal 0.985 -0.172 0.004
outer loop
vertex -47.3 57.1 41.9
vertex -47.3 57 37.5
vertex -47 58.8 41
endloop
endfacet
facet normal 0.858 0.435 -0.273
outer loop
vertex -46.2 55.1 42.8
vertex -46.3 53.1 39.3
vertex -47.7 55.3 38.4
endloop
endfacet
facet normal 0.888 0.36 -0.286
outer loop
vertex -46.2 55.1 42.8
vertex -47.7 55.3 38.4
vertex -47.3 57.1 41.9
endloop
endfacet
facet normal 0.185 0.851 -0.492
outer loop
vertex -35.8 52.9 42.9
vertex -46.3 53.1 39.3
vertex -46.2 55.1 42.8
endloop
endfacet
facet normal 0.166 0.884 -0.436
outer loop
vertex -35.8 52.9 42.9
vertex -36.2 51.2 39.3
vertex -46.3 53.1 39.3
endloop
endfacet
facet normal -0.628 0.728 -0.274
outer loop
vertex -35.8 52.9 42.9
vertex -34.3 52.5 38.4
vertex -36.2 51.2 39.3
endloop
endfacet
facet normal -0.682 0.673 -0.287
outer loop
vertex -33.9 54.4 41.9
vertex -34.3 52.5 38.4
vertex -35.8 52.9 42.9
endloop
endfacet
facet normal -0.976 0.217 0
outer loop
vertex -33.5 56.1 41
vertex -33.9 54.3 37.5
vertex -34.3 52.5 38.4
endloop
endfacet
facet normal -0.975 0.224 -0.01
outer loop
vertex -33.5 56.1 41
vertex -34.3 52.5 38.4
vertex -33.9 54.4 41.9
endloop
endfacet
facet normal -0.848 -0.4 0.347
outer loop
vertex -34.4 57.7 40.2
vertex -35.3 56.4 36.5
vertex -33.9 54.3 37.5
endloop
endfacet
facet normal -0.889 -0.357 0.285
outer loop
vertex -34.4 57.7 40.2
vertex -33.9 54.3 37.5
vertex -33.5 56.1 41
endloop
endfacet
facet normal -0.48 -0.785 0.392
outer loop
vertex -36.2 58.7 40
vertex -35.3 56.4 36.5
vertex -34.4 57.7 40.2
endloop
endfacet
facet normal -0.077 -0.974 0.215
outer loop
vertex 103.1 -59.2 0
vertex 23.2 -59.9 -31.7
vertex 23.5 -60.1 -32.5
endloop
endfacet
facet normal 0.006 -1 0.003
outer loop
vertex 103.4 -59.5 -0.8
vertex 23.5 -60.1 -32.5
vertex 23.8 -60.1 -33.2
endloop
endfacet
facet normal -0.116 -0.944 0.31
outer loop
vertex 103.4 -59.5 -0.8
vertex 103.1 -59.2 0
vertex 23.5 -60.1 -32.5
endloop
endfacet
facet normal 0.147 -0.924 -0.354
outer loop
vertex 103.7 -59.5 -1.5
vertex 23.8 -60.1 -33.2
vertex 24 -59.8 -33.9
endloop
endfacet
facet normal 0.006 -1 0.003
outer loop
vertex 103.7 -59.5 -1.5
vertex 103.4 -59.5 -0.8
vertex 23.8 -60.1 -33.2
endloop
endfacet
facet normal 0.326 -0.507 -0.798
outer loop
vertex 104.5 -59.3 -1.3
vertex 103.7 -59.5 -1.5
vertex 24 -59.8 -33.9
endloop
endfacet
facet normal -0.197 -0.967 0.161
outer loop
vertex -44.7 -46.1 -31.7
vertex 23.2 -60.1 -32.9
vertex 23.2 -59.9 -31.7
endloop
endfacet
facet normal -0.193 -0.956 0.221
outer loop
vertex -45.2 -46.3 -33
vertex 23.2 -60.1 -32.9
vertex -44.7 -46.1 -31.7
endloop
endfacet
facet normal -0.191 -0.94 -0.282
outer loop
vertex -44.7 -46 -33.9
vertex 23.2 -59.8 -33.9
vertex 23.2 -60.1 -32.9
endloop
endfacet
facet normal -0.181 -0.899 -0.4
outer loop
vertex -44.7 -46 -33.9
vertex 23.2 -60.1 -32.9
vertex -45.2 -46.3 -33
endloop
endfacet
facet normal -0.139 -0.683 -0.717
outer loop
vertex -44.5 -45.2 -34.7
vertex 23.4 -59 -34.7
vertex 23.2 -59.8 -33.9
endloop
endfacet
facet normal -0.139 -0.683 -0.717
outer loop
vertex -44.5 -45.2 -34.7
vertex 23.2 -59.8 -33.9
vertex -44.7 -46 -33.9
endloop
endfacet
facet normal -0.287 -0.922 0.259
outer loop
vertex -44.7 -46.1 -31.7
vertex -118 -14.4 0
vertex -118.4 -14.5 -0.8
endloop
endfacet
facet normal -0.403 -0.915 -0.016
outer loop
vertex -45.1 -46.2 -32.5
vertex -118.4 -14.5 -0.8
vertex -118.6 -14.4 -1.5
endloop
endfacet
facet normal -0.287 -0.922 0.259
outer loop
vertex -45.1 -46.2 -32.5
vertex -44.7 -46.1 -31.7
vertex -118.4 -14.5 -0.8
endloop
endfacet
facet normal -0.49 -0.81 -0.323
outer loop
vertex -45.3 -46.1 -33.2
vertex -118.6 -14.4 -1.5
vertex -118.8 -14 -2.2
endloop
endfacet
facet normal -0.403 -0.915 -0.016
outer loop
vertex -45.3 -46.1 -33.2
vertex -45.1 -46.2 -32.5
vertex -118.6 -14.4 -1.5
endloop
endfacet
facet normal -0.499 -0.781 -0.375
outer loop
vertex -45.4 -45.7 -33.9
vertex -45.3 -46.1 -33.2
vertex -118.8 -14 -2.2
endloop
endfacet
facet normal -0.081 0.276 0.958
outer loop
vertex -102.2 19.1 66
vertex -97.3 18.1 66.7
vertex -97.1 19.2 66.4
endloop
endfacet
facet normal -0.185 -0.291 0.939
outer loop
vertex -102.8 17.4 65.4
vertex -97.6 17 66.3
vertex -97.3 18.1 66.7
endloop
endfacet
facet normal -0.171 -0.731 0.661
outer loop
vertex -102.8 17.4 65.4
vertex -97.7 16.3 65.5
vertex -97.6 17 66.3
endloop
endfacet
facet normal -0.189 -0.267 0.945
outer loop
vertex -102.8 17.4 65.4
vertex -97.3 18.1 66.7
vertex -102.2 19.1 66
endloop
endfacet
facet normal -0.372 -0.327 0.869
outer loop
vertex -108.1 17.3 62.8
vertex -102.2 19.1 66
vertex -106.7 18.9 64
endloop
endfacet
facet normal -0.432 -0.161 0.887
outer loop
vertex -108.1 17.3 62.8
vertex -102.8 17.4 65.4
vertex -102.2 19.1 66
endloop
endfacet
facet normal -0.627 -0.036 0.778
outer loop
vertex -110.5 18 60.9
vertex -108.1 17.3 62.8
vertex -106.7 18.9 64
endloop
endfacet
facet normal -0.241 -0.818 0.522
outer loop
vertex -108.1 17.3 62.8
vertex -112 15 57.4
vertex -102.8 17.4 65.4
endloop
endfacet
facet normal -0.971 0.021 0.237
outer loop
vertex -113.1 16.4 57
vertex -114.3 15.1 52.2
vertex -114.2 14.1 52.7
endloop
endfacet
facet normal -0.791 -0.415 0.45
outer loop
vertex -112 15 57.4
vertex -114.2 14.1 52.7
vertex -113.5 13.2 53.1
endloop
endfacet
facet normal -0.634 -0.432 0.642
outer loop
vertex -112 15 57.4
vertex -108.1 17.3 62.8
vertex -110.5 18 60.9
endloop
endfacet
facet normal -0.761 -0.471 0.446
outer loop
vertex -112 15 57.4
vertex -113.1 16.4 57
vertex -114.2 14.1 52.7
endloop
endfacet
facet normal -0.695 -0.371 0.616
outer loop
vertex -112 15 57.4
vertex -110.5 18 60.9
vertex -113.1 16.4 57
endloop
endfacet
facet normal -0.992 -0.038 0.122
outer loop
vertex -119.7 -13.1 -0.6
vertex -114.2 14.1 52.7
vertex -114.3 15.1 52.2
endloop
endfacet
facet normal -0.992 -0.038 0.122
outer loop
vertex -119.7 -13.1 -0.6
vertex -114.3 15.1 52.2
vertex -119.8 -12.1 -1.1
endloop
endfacet
facet normal -0.811 -0.484 0.33
outer loop
vertex -119 -13.9 -0.2
vertex -113.5 13.2 53.1
vertex -114.2 14.1 52.7
endloop
endfacet
facet normal -0.785 -0.515 0.344
outer loop
vertex -119 -13.9 -0.2
vertex -114.2 14.1 52.7
vertex -119.7 -13.1 -0.6
endloop
endfacet
facet normal -0.318 -0.83 0.458
outer loop
vertex -118 -14.4 0
vertex -112 15 57.4
vertex -113.5 13.2 53.1
endloop
endfacet
facet normal -0.471 -0.766 0.438
outer loop
vertex -118 -14.4 0
vertex -113.5 13.2 53.1
vertex -119 -13.9 -0.2
endloop
endfacet
facet normal -0.469 0.522 0.713
outer loop
vertex -18.3 -27.8 12.8
vertex -8.4 -26.7 18.5
vertex -18.2 -27.3 12.5
endloop
endfacet
facet normal 0.882 -0.36 -0.305
outer loop
vertex -15.3 -25.2 18.4
vertex -18.3 -27.8 12.8
vertex -18.2 -27.3 12.5
endloop
endfacet
facet normal -0.67 0.476 0.57
outer loop
vertex 4.6 -24.9 26.9
vertex 9.1 -23.6 31.1
vertex 9.2 -23.1 30.8
endloop
endfacet
facet normal -0.67 0.476 0.57
outer loop
vertex 4.6 -24.9 26.9
vertex 9.2 -23.1 30.8
vertex 4.7 -24.4 26.6
endloop
endfacet
facet normal 0.101 0.497 0.862
outer loop
vertex -12.2 -21.5 26.9
vertex 4.6 -24.9 26.9
vertex 4.7 -24.4 26.6
endloop
endfacet
facet normal 0.101 0.497 0.862
outer loop
vertex -12.2 -21.5 26.9
vertex 4.7 -24.4 26.6
vertex -12.1 -21 26.6
endloop
endfacet
facet normal -0.101 -0.497 -0.862
outer loop
vertex 9.2 -23.1 30.8
vertex -10.6 -19.6 31.1
vertex -10.5 -19.1 30.8
endloop
endfacet
facet normal -0.101 -0.497 -0.862
outer loop
vertex 9.1 -23.6 31.1
vertex -10.6 -19.6 31.1
vertex 9.2 -23.1 30.8
endloop
endfacet
facet normal 0.926 -0.312 -0.212
outer loop
vertex -10.6 -19.6 31.1
vertex -12.2 -21.5 26.9
vertex -12.1 -21 26.6
endloop
endfacet
facet normal 0.926 -0.312 -0.212
outer loop
vertex -10.6 -19.6 31.1
vertex -12.1 -21 26.6
vertex -10.5 -19.1 30.8
endloop
endfacet
facet normal -0.687 0.413 0.597
outer loop
vertex -1.8 -26.8 20.5
vertex 2.6 -25.7 24.8
vertex 2.7 -25.1 24.5
endloop
endfacet
facet normal -0.102 -0.497 -0.862
outer loop
vertex 2.6 -25.7 24.8
vertex -13 -22.5 24.8
vertex -12.9 -22 24.5
endloop
endfacet
facet normal -0.086 -0.434 -0.897
outer loop
vertex 2.6 -25.7 24.8
vertex -12.9 -22 24.5
vertex 2.7 -25.1 24.5
endloop
endfacet
facet normal 0.924 -0.315 -0.217
outer loop
vertex -13 -22.5 24.8
vertex -14.6 -24.3 20.6
vertex -12.9 -22 24.5
endloop
endfacet
facet normal -0.199 -0.527 -0.826
outer loop
vertex -98.4 12.9 -58.8
vertex -44.5 -45.2 -34.7
vertex -44.8 -45.4 -34.5
endloop
endfacet
facet normal -0.283 -0.58 -0.764
outer loop
vertex -98.7 12.7 -58.6
vertex -44.8 -45.4 -34.5
vertex -45.2 -45.6 -34.2
endloop
endfacet
facet normal -0.199 -0.527 -0.826
outer loop
vertex -98.7 12.7 -58.6
vertex -98.4 12.9 -58.8
vertex -44.8 -45.4 -34.5
endloop
endfacet
facet normal -0.486 -0.679 -0.55
outer loop
vertex -99.1 12.5 -58.3
vertex -45.2 -45.6 -34.2
vertex -45.4 -45.7 -33.9
endloop
endfacet
facet normal -0.283 -0.58 -0.764
outer loop
vertex -99.1 12.5 -58.3
vertex -98.7 12.7 -58.6
vertex -45.2 -45.6 -34.2
endloop
endfacet
facet normal -0.566 -0.703 -0.431
outer loop
vertex -101.5 14.8 -58.9
vertex -99.1 12.5 -58.3
vertex -45.4 -45.7 -33.9
endloop
endfacet
facet normal -0.021 -0.564 -0.825
outer loop
vertex 23.6 -59.3 -34.5
vertex 23.4 -59 -34.7
vertex 95.7 -26.4 -58.8
endloop
endfacet
facet normal 0.067 -0.683 -0.727
outer loop
vertex 23.8 -59.6 -34.2
vertex 95.7 -26.4 -58.8
vertex 96.3 -27.3 -57.9
endloop
endfacet
facet normal 0.067 -0.683 -0.727
outer loop
vertex 23.8 -59.6 -34.2
vertex 23.6 -59.3 -34.5
vertex 95.7 -26.4 -58.8
endloop
endfacet
facet normal 0.145 -0.776 -0.614
outer loop
vertex 24 -59.8 -33.9
vertex 23.8 -59.6 -34.2
vertex 96.3 -27.3 -57.9
endloop
endfacet
facet normal -0.177 -0.864 0.472
outer loop
vertex 30.2 -39.3 -45.5
vertex 51 -43.5 -45.4
vertex 51.5 -41.2 -41
endloop
endfacet
facet normal -0.175 -0.87 0.46
outer loop
vertex 30.6 -37 -41
vertex 30.2 -39.3 -45.5
vertex 51.5 -41.2 -41
endloop
endfacet
facet normal 0.639 -0.72 0.271
outer loop
vertex 29.5 -38 -40.4
vertex 29.2 -40 -45
vertex 30.2 -39.3 -45.5
endloop
endfacet
facet normal 0.724 -0.639 0.262
outer loop
vertex 29.5 -38 -40.4
vertex 30.2 -39.3 -45.5
vertex 30.6 -37 -41
endloop
endfacet
facet normal 0.992 -0.128 -0.009
outer loop
vertex 29.5 -38 -40.4
vertex 29.1 -40.8 -44.6
vertex 29.2 -40 -45
endloop
endfacet
facet normal 0.879 0.39 -0.275
outer loop
vertex 30.1 -39.6 -39.7
vertex 29.7 -41.8 -44.1
vertex 29.1 -40.8 -44.6
endloop
endfacet
facet normal 0.937 0.242 -0.251
outer loop
vertex 30.1 -39.6 -39.7
vertex 29.1 -40.8 -44.6
vertex 29.5 -38 -40.4
endloop
endfacet
facet normal 0.185 0.872 -0.453
outer loop
vertex 49.7 -46 -44
vertex 29.7 -41.8 -44.1
vertex 30.1 -39.6 -39.7
endloop
endfacet
facet normal 0.172 0.855 -0.489
outer loop
vertex 51 -43.8 -39.7
vertex 49.7 -46 -44
vertex 30.1 -39.6 -39.7
endloop
endfacet
facet normal -0.171 0.897 -0.407
outer loop
vertex 51 -43.8 -39.7
vertex 50.7 -45.9 -44.2
vertex 49.7 -46 -44
endloop
endfacet
facet normal -0.753 0.62 -0.222
outer loop
vertex 52.1 -42.8 -40.3
vertex 51.7 -44.9 -44.8
vertex 50.7 -45.9 -44.2
endloop
endfacet
facet normal -0.723 0.644 -0.252
outer loop
vertex 52.1 -42.8 -40.3
vertex 50.7 -45.9 -44.2
vertex 51 -43.8 -39.7
endloop
endfacet
facet normal -0.902 -0.332 0.276
outer loop
vertex 51.5 -41.2 -41
vertex 51 -43.5 -45.4
vertex 51.7 -44.9 -44.8
endloop
endfacet
facet normal -0.942 -0.263 0.207
outer loop
vertex 51.5 -41.2 -41
vertex 51.7 -44.9 -44.8
vertex 52.1 -42.8 -40.3
endloop
endfacet
facet normal -0.183 -0.875 0.448
outer loop
vertex 31.9 -30.9 -44.3
vertex 52.2 -37.4 -48.7
vertex 52.7 -35.2 -44.2
endloop
endfacet
facet normal -0.159 -0.844 0.512
outer loop
vertex 31.9 -30.9 -44.3
vertex 30.8 -33.3 -48.6
vertex 52.2 -37.4 -48.7
endloop
endfacet
facet normal 0.695 -0.689 0.207
outer loop
vertex 30.7 -31.9 -43.6
vertex 30.8 -33.3 -48.6
vertex 31.9 -30.9 -44.3
endloop
endfacet
facet normal 0.954 -0.284 0.099
outer loop
vertex 30.7 -31.9 -43.6
vertex 30.3 -34.7 -47.8
vertex 30.8 -33.3 -48.6
endloop
endfacet
facet normal 0.879 0.39 -0.275
outer loop
vertex 31.3 -33.5 -42.9
vertex 30.9 -35.7 -47.3
vertex 30.3 -34.7 -47.8
endloop
endfacet
facet normal 0.937 0.242 -0.251
outer loop
vertex 31.3 -33.5 -42.9
vertex 30.3 -34.7 -47.8
vertex 30.7 -31.9 -43.6
endloop
endfacet
facet normal 0.18 0.873 -0.453
outer loop
vertex 51.7 -40 -47.3
vertex 30.9 -35.7 -47.3
vertex 31.3 -33.5 -42.9
endloop
endfacet
facet normal 0.174 0.865 -0.472
outer loop
vertex 52.2 -37.7 -42.9
vertex 51.7 -40 -47.3
vertex 31.3 -33.5 -42.9
endloop
endfacet
facet normal -0.758 0.615 -0.215
outer loop
vertex 53.3 -36.7 -43.5
vertex 52.9 -38.8 -48.1
vertex 51.7 -40 -47.3
endloop
endfacet
facet normal -0.723 0.643 -0.254
outer loop
vertex 53.3 -36.7 -43.5
vertex 51.7 -40 -47.3
vertex 52.2 -37.7 -42.9
endloop
endfacet
facet normal -0.903 -0.338 0.265
outer loop
vertex 52.7 -35.2 -44.2
vertex 52.2 -37.4 -48.7
vertex 52.9 -38.8 -48.1
endloop
endfacet
facet normal -0.938 -0.278 0.208
outer loop
vertex 52.7 -35.2 -44.2
vertex 52.9 -38.8 -48.1
vertex 53.3 -36.7 -43.5
endloop
endfacet
facet normal -0.18 -0.87 0.459
outer loop
vertex 33.2 -24.8 -47.5
vertex 53.4 -31.3 -51.9
vertex 54 -29.1 -47.5
endloop
endfacet
facet normal -0.16 -0.844 0.512
outer loop
vertex 33.2 -24.8 -47.5
vertex 32.1 -27.2 -51.8
vertex 53.4 -31.3 -51.9
endloop
endfacet
facet normal 0.686 -0.696 0.213
outer loop
vertex 32 -25.8 -46.9
vertex 32.1 -27.2 -51.8
vertex 33.2 -24.8 -47.5
endloop
endfacet
facet normal 0.935 -0.335 0.115
outer loop
vertex 32 -25.8 -46.9
vertex 31.5 -28.6 -51
vertex 32.1 -27.2 -51.8
endloop
endfacet
facet normal 0.852 0.437 -0.29
outer loop
vertex 32.5 -27.3 -46.1
vertex 32.2 -29.7 -50.6
vertex 31.5 -28.6 -51
endloop
endfacet
facet normal 0.952 0.187 -0.244
outer loop
vertex 32.5 -27.3 -46.1
vertex 31.5 -28.6 -51
vertex 32 -25.8 -46.9
endloop
endfacet
facet normal 0.178 0.863 -0.472
outer loop
vertex 53.3 -31.6 -46.1
vertex 32.2 -29.7 -50.6
vertex 32.5 -27.3 -46.1
endloop
endfacet
facet normal 0.176 0.872 -0.457
outer loop
vertex 53.3 -31.6 -46.1
vertex 53 -33.9 -50.6
vertex 32.2 -29.7 -50.6
endloop
endfacet
facet normal -0.777 0.599 -0.193
outer loop
vertex 54.6 -30.6 -46.8
vertex 54.1 -32.7 -51.3
vertex 53 -33.9 -50.6
endloop
endfacet
facet normal -0.678 0.672 -0.298
outer loop
vertex 54.6 -30.6 -46.8
vertex 53 -33.9 -50.6
vertex 53.3 -31.6 -46.1
endloop
endfacet
facet normal -0.9 -0.327 0.286
outer loop
vertex 54 -29.1 -47.5
vertex 53.4 -31.3 -51.9
vertex 54.1 -32.7 -51.3
endloop
endfacet
facet normal -0.936 -0.268 0.229
outer loop
vertex 54 -29.1 -47.5
vertex 54.1 -32.7 -51.3
vertex 54.6 -30.6 -46.8
endloop
endfacet
facet normal -0.181 -0.874 0.451
outer loop
vertex 34.4 -18.7 -50.7
vertex 54.6 -25.2 -55.2
vertex 55.2 -23 -50.7
endloop
endfacet
facet normal -0.184 -0.878 0.441
outer loop
vertex 34.4 -18.7 -50.7
vertex 34.6 -21 -55.2
vertex 54.6 -25.2 -55.2
endloop
endfacet
facet normal 0.134 -0.88 0.456
outer loop
vertex 34.4 -18.7 -50.7
vertex 33.6 -21.1 -55.1
vertex 34.6 -21 -55.2
endloop
endfacet
facet normal 0.706 -0.67 0.231
outer loop
vertex 33.2 -19.8 -50.1
vertex 32.9 -21.7 -54.7
vertex 33.6 -21.1 -55.1
endloop
endfacet
facet normal 0.717 -0.658 0.228
outer loop
vertex 33.2 -19.8 -50.1
vertex 33.6 -21.1 -55.1
vertex 34.4 -18.7 -50.7
endloop
endfacet
facet normal 0.993 -0.119 -0.016
outer loop
vertex 33.2 -19.8 -50.1
vertex 32.8 -22.6 -54.2
vertex 32.9 -21.7 -54.7
endloop
endfacet
facet normal 0.867 0.404 -0.29
outer loop
vertex 33.8 -21.3 -49.4
vertex 33.4 -23.6 -53.8
vertex 32.8 -22.6 -54.2
endloop
endfacet
facet normal 0.932 0.251 -0.262
outer loop
vertex 33.8 -21.3 -49.4
vertex 32.8 -22.6 -54.2
vertex 33.2 -19.8 -50.1
endloop
endfacet
facet normal 0.175 0.866 -0.469
outer loop
vertex 54.6 -25.5 -49.4
vertex 33.4 -23.6 -53.8
vertex 33.8 -21.3 -49.4
endloop
endfacet
facet normal 0.174 0.868 -0.465
outer loop
vertex 54.6 -25.5 -49.4
vertex 54.3 -27.8 -53.8
vertex 33.4 -23.6 -53.8
endloop
endfacet
facet normal -0.778 0.593 -0.207
outer loop
vertex 55.8 -24.5 -50
vertex 55.4 -26.6 -54.5
vertex 54.3 -27.8 -53.8
endloop
endfacet
facet normal -0.694 0.656 -0.296
outer loop
vertex 55.8 -24.5 -50
vertex 54.3 -27.8 -53.8
vertex 54.6 -25.5 -49.4
endloop
endfacet
facet normal -0.886 -0.359 0.294
outer loop
vertex 55.2 -23 -50.7
vertex 54.6 -25.2 -55.2
vertex 55.4 -26.6 -54.5
endloop
endfacet
facet normal -0.937 -0.276 0.212
outer loop
vertex 55.2 -23 -50.7
vertex 55.4 -26.6 -54.5
vertex 55.8 -24.5 -50
endloop
endfacet
facet normal -0.177 -0.864 0.472
outer loop
vertex -63.9 -20.2 -45.5
vertex -43.1 -24.4 -45.4
vertex -42.6 -22.1 -41
endloop
endfacet
facet normal -0.172 -0.879 0.445
outer loop
vertex -63.5 -18 -41
vertex -63.9 -20.2 -45.5
vertex -42.6 -22.1 -41
endloop
endfacet
facet normal 0.764 -0.593 0.256
outer loop
vertex -64.6 -18.9 -40.4
vertex -65.1 -21.4 -44.7
vertex -63.9 -20.2 -45.5
endloop
endfacet
facet normal 0.693 -0.67 0.266
outer loop
vertex -64.6 -18.9 -40.4
vertex -63.9 -20.2 -45.5
vertex -63.5 -18 -41
endloop
endfacet
facet normal 0.926 0.28 -0.254
outer loop
vertex -64 -20.5 -39.7
vertex -64.6 -22.6 -44.2
vertex -65.1 -21.4 -44.7
endloop
endfacet
facet normal 0.937 0.242 -0.25
outer loop
vertex -64 -20.5 -39.7
vertex -65.1 -21.4 -44.7
vertex -64.6 -18.9 -40.4
endloop
endfacet
facet normal 0.445 0.787 -0.427
outer loop
vertex -64 -20.5 -39.7
vertex -63.7 -23 -44
vertex -64.6 -22.6 -44.2
endloop
endfacet
facet normal 0.168 0.857 -0.487
outer loop
vertex -43.6 -27 -44.1
vertex -63.7 -23 -44
vertex -64 -20.5 -39.7
endloop
endfacet
facet normal 0.174 0.865 -0.472
outer loop
vertex -43.1 -24.7 -39.7
vertex -43.6 -27 -44.1
vertex -64 -20.5 -39.7
endloop
endfacet
facet normal -0.683 0.669 -0.293
outer loop
vertex -42 -23.7 -40.3
vertex -42.7 -26.3 -44.6
vertex -43.6 -27 -44.1
endloop
endfacet
facet normal -0.723 0.643 -0.254
outer loop
vertex -42 -23.7 -40.3
vertex -43.6 -27 -44.1
vertex -43.1 -24.7 -39.7
endloop
endfacet
facet normal -0.974 0.226 0.022
outer loop
vertex -42 -23.7 -40.3
vertex -42.5 -25.4 -45
vertex -42.7 -26.3 -44.6
endloop
endfacet
facet normal -0.865 -0.397 0.306
outer loop
vertex -42.6 -22.1 -41
vertex -43.1 -24.4 -45.4
vertex -42.5 -25.4 -45
endloop
endfacet
facet normal -0.943 -0.267 0.197
outer loop
vertex -42.6 -22.1 -41
vertex -42.5 -25.4 -45
vertex -42 -23.7 -40.3
endloop
endfacet
facet normal -0.182 -0.874 0.451
outer loop
vertex -62.2 -11.8 -44.3
vertex -41.9 -18.3 -48.7
vertex -41.3 -16.1 -44.2
endloop
endfacet
facet normal -0.175 -0.864 0.472
outer loop
vertex -62.2 -11.8 -44.3
vertex -62.7 -14.1 -48.7
vertex -41.9 -18.3 -48.7
endloop
endfacet
facet normal 0.753 -0.609 0.247
outer loop
vertex -63.4 -12.9 -43.6
vertex -63.9 -15.3 -48
vertex -62.7 -14.1 -48.7
endloop
endfacet
facet normal 0.729 -0.637 0.25
outer loop
vertex -63.4 -12.9 -43.6
vertex -62.7 -14.1 -48.7
vertex -62.2 -11.8 -44.3
endloop
endfacet
facet normal 0.901 0.339 -0.272
outer loop
vertex -62.7 -14.4 -42.9
vertex -63.2 -16.6 -47.3
vertex -63.9 -15.3 -48
endloop
endfacet
facet normal 0.915 0.302 -0.268
outer loop
vertex -62.7 -14.4 -42.9
vertex -63.9 -15.3 -48
vertex -63.4 -12.9 -43.6
endloop
endfacet
facet normal 0.18 0.871 -0.456
outer loop
vertex -42.4 -20.9 -47.3
vertex -63.2 -16.6 -47.3
vertex -62.7 -14.4 -42.9
endloop
endfacet
facet normal 0.175 0.864 -0.472
outer loop
vertex -41.9 -18.6 -42.9
vertex -42.4 -20.9 -47.3
vertex -62.7 -14.4 -42.9
endloop
endfacet
facet normal -0.646 0.69 -0.327
outer loop
vertex -40.8 -17.6 -43.5
vertex -41.4 -20.2 -47.8
vertex -42.4 -20.9 -47.3
endloop
endfacet
facet normal -0.723 0.643 -0.254
outer loop
vertex -40.8 -17.6 -43.5
vertex -42.4 -20.9 -47.3
vertex -41.9 -18.6 -42.9
endloop
endfacet
facet normal -0.976 0.219 0.004
outer loop
vertex -40.8 -17.6 -43.5
vertex -41.2 -19.3 -48.2
vertex -41.4 -20.2 -47.8
endloop
endfacet
facet normal -0.844 -0.429 0.322
outer loop
vertex -41.3 -16.1 -44.2
vertex -41.9 -18.3 -48.7
vertex -41.2 -19.3 -48.2
endloop
endfacet
facet normal -0.956 -0.24 0.168
outer loop
vertex -41.3 -16.1 -44.2
vertex -41.2 -19.3 -48.2
vertex -40.8 -17.6 -43.5
endloop
endfacet
facet normal -0.176 -0.871 0.459
outer loop
vertex -60.9 -5.8 -47.5
vertex -40.7 -12.2 -51.9
vertex -40.1 -10 -47.5
endloop
endfacet
facet normal -0.176 -0.871 0.459
outer loop
vertex -60.9 -5.8 -47.5
vertex -61.5 -8 -51.9
vertex -40.7 -12.2 -51.9
endloop
endfacet
facet normal 0.781 -0.58 0.233
outer loop
vertex -62.1 -6.8 -46.9
vertex -62.6 -9.2 -51.2
vertex -61.5 -8 -51.9
endloop
endfacet
facet normal 0.69 -0.681 0.246
outer loop
vertex -62.1 -6.8 -46.9
vertex -61.5 -8 -51.9
vertex -60.9 -5.8 -47.5
endloop
endfacet
facet normal 0.906 0.35 -0.239
outer loop
vertex -61.6 -8.3 -46.1
vertex -61.9 -10.6 -50.6
vertex -62.6 -9.2 -51.2
endloop
endfacet
facet normal 0.954 0.2 -0.222
outer loop
vertex -61.6 -8.3 -46.1
vertex -62.6 -9.2 -51.2
vertex -62.1 -6.8 -46.9
endloop
endfacet
facet normal 0.175 0.872 -0.457
outer loop
vertex -40.7 -12.5 -46.1
vertex -61.9 -10.6 -50.6
vertex -61.6 -8.3 -46.1
endloop
endfacet
facet normal 0.169 0.891 -0.422
outer loop
vertex -40.7 -12.5 -46.1
vertex -40.6 -14.7 -50.7
vertex -61.9 -10.6 -50.6
endloop
endfacet
facet normal -0.709 0.63 -0.317
outer loop
vertex -39.5 -11.5 -46.8
vertex -40.6 -14.7 -50.7
vertex -40.7 -12.5 -46.1
endloop
endfacet
facet normal -0.927 0.372 -0.044
outer loop
vertex -39.5 -11.5 -46.8
vertex -40 -13.3 -51.5
vertex -40.6 -14.7 -50.7
endloop
endfacet
facet normal -0.847 -0.42 0.326
outer loop
vertex -40.1 -10 -47.5
vertex -40.7 -12.2 -51.9
vertex -40 -13.3 -51.5
endloop
endfacet
facet normal -0.938 -0.279 0.207
outer loop
vertex -40.1 -10 -47.5
vertex -40 -13.3 -51.5
vertex -39.5 -11.5 -46.8
endloop
endfacet
facet normal -0.178 -0.881 0.439
outer loop
vertex -59.7 0.3 -50.7
vertex -40.1 -5.9 -55.2
vertex -38.9 -3.9 -50.7
endloop
endfacet
facet normal -0.165 -0.865 0.474
outer loop
vertex -59.7 0.3 -50.7
vertex -60.3 -2 -55.1
vertex -40.1 -5.9 -55.2
endloop
endfacet
facet normal 0.759 -0.602 0.248
outer loop
vertex -60.9 -0.7 -50.1
vertex -61.4 -3.1 -54.4
vertex -60.3 -2 -55.1
endloop
endfacet
facet normal 0.691 -0.675 0.258
outer loop
vertex -60.9 -0.7 -50.1
vertex -60.3 -2 -55.1
vertex -59.7 0.3 -50.7
endloop
endfacet
facet normal 0.904 0.34 -0.26
outer loop
vertex -60.3 -2.2 -49.4
vertex -60.7 -4.5 -53.8
vertex -61.4 -3.1 -54.4
endloop
endfacet
facet normal 0.933 0.256 -0.251
outer loop
vertex -60.3 -2.2 -49.4
vertex -61.4 -3.1 -54.4
vertex -60.9 -0.7 -50.1
endloop
endfacet
facet normal 0.179 0.865 -0.469
outer loop
vertex -39.5 -6.5 -49.4
vertex -60.7 -4.5 -53.8
vertex -60.3 -2.2 -49.4
endloop
endfacet
facet normal 0.17 0.896 -0.411
outer loop
vertex -39.5 -6.5 -49.4
vertex -39.3 -8.6 -53.9
vertex -60.7 -4.5 -53.8
endloop
endfacet
facet normal -0.696 0.638 -0.329
outer loop
vertex -38.3 -5.5 -50
vertex -39.3 -8.6 -53.9
vertex -39.5 -6.5 -49.4
endloop
endfacet
facet normal -0.945 0.327 -0.018
outer loop
vertex -38.3 -5.5 -50
vertex -38.8 -7.2 -54.7
vertex -39.3 -8.6 -53.9
endloop
endfacet
facet normal -0.91 -0.33 0.25
outer loop
vertex -38.9 -3.9 -50.7
vertex -39.2 -6.4 -55.1
vertex -38.8 -7.2 -54.7
endloop
endfacet
facet normal -0.943 -0.267 0.197
outer loop
vertex -38.9 -3.9 -50.7
vertex -38.8 -7.2 -54.7
vertex -38.3 -5.5 -50
endloop
endfacet
facet normal -0.47 -0.753 0.46
outer loop
vertex -38.9 -3.9 -50.7
vertex -40.1 -5.9 -55.2
vertex -39.2 -6.4 -55.1
endloop
endfacet
facet normal -0.846 -0.35 -0.401
outer loop
vertex -114.9 11.1 -38.9
vertex -114.4 13.9 -42.4
vertex -112.1 14.3 -47.6
endloop
endfacet
facet normal -0.914 -0.185 -0.362
outer loop
vertex -114.6 10.4 -39.3
vertex -114.9 11.1 -38.9
vertex -112.1 14.3 -47.6
endloop
endfacet
facet normal -0.257 -0.463 -0.848
outer loop
vertex -101.5 14.8 -58.9
vertex -98.4 12.9 -58.8
vertex -98.7 12.7 -58.6
endloop
endfacet
facet normal -0.318 -0.536 -0.782
outer loop
vertex -101.5 14.8 -58.9
vertex -98.7 12.7 -58.6
vertex -99.1 12.5 -58.3
endloop
endfacet
facet normal -0.696 -0.515 -0.5
outer loop
vertex -112.7 15.5 -48
vertex -110.5 16.9 -52.5
vertex -112.1 14.3 -47.6
endloop
endfacet
facet normal -0.77 -0.512 -0.38
outer loop
vertex -112.7 15.5 -48
vertex -112.1 14.3 -47.6
vertex -114.4 13.9 -42.4
endloop
endfacet
facet normal -0.994 0.071 -0.086
outer loop
vertex -119.8 -12.1 -1.1
vertex -114.4 13.9 -42.4
vertex -114.9 11.1 -38.9
endloop
endfacet
facet normal -0.93 -0.241 -0.276
outer loop
vertex -119.8 -12.8 -1.5
vertex -114.9 11.1 -38.9
vertex -114.6 10.4 -39.3
endloop
endfacet
facet normal -0.994 0.055 -0.095
outer loop
vertex -119.8 -12.8 -1.5
vertex -119.8 -12.1 -1.1
vertex -114.9 11.1 -38.9
endloop
endfacet
facet normal -0.839 -0.404 -0.364
outer loop
vertex -119.4 -13.9 -1.2
vertex -119.8 -12.8 -1.5
vertex -114.6 10.4 -39.3
endloop
endfacet
facet normal -0.62 -0.621 -0.479
outer loop
vertex -118.8 -14 -2.2
vertex -114.6 10.4 -39.3
vertex -112.1 14.3 -47.6
endloop
endfacet
facet normal -0.767 -0.493 -0.411
outer loop
vertex -118.8 -14 -2.2
vertex -119.4 -13.9 -1.2
vertex -114.6 10.4 -39.3
endloop
endfacet
facet normal 0.084 0.474 0.876
outer loop
vertex 59.8 6.5 52.1
vertex 58.7 5.4 52.8
vertex 59.3 4 53.5
endloop
endfacet
facet normal 0.095 0.475 0.875
outer loop
vertex 84.6 1.5 52.1
vertex 59.3 4 53.5
vertex 84.2 -1 53.5
endloop
endfacet
facet normal 0.095 0.472 0.877
outer loop
vertex 84.6 1.5 52.1
vertex 59.8 6.5 52.1
vertex 59.3 4 53.5
endloop
endfacet
facet normal 0.089 0.476 0.875
outer loop
vertex 84.6 1.5 52.1
vertex 84.2 -1 53.5
vertex 85.2 0.1 52.8
endloop
endfacet
facet normal 0.138 0.439 0.888
outer loop
vertex 61 12.6 48.9
vertex 60 11.5 49.6
vertex 60.6 10.1 50.2
endloop
endfacet
facet normal 0.09 0.445 0.891
outer loop
vertex 85.9 7.6 48.9
vertex 60.6 10.1 50.2
vertex 85.4 5.1 50.2
endloop
endfacet
facet normal 0.09 0.448 0.889
outer loop
vertex 85.9 7.6 48.9
vertex 61 12.6 48.9
vertex 60.6 10.1 50.2
endloop
endfacet
facet normal 0.028 0.457 0.889
outer loop
vertex 85.9 7.6 48.9
vertex 85.4 5.1 50.2
vertex 86.5 6.2 49.6
endloop
endfacet
facet normal 0.05 0.439 0.897
outer loop
vertex 62.3 18.7 45.7
vertex 61.2 17.6 46.3
vertex 61.8 16.1 47
endloop
endfacet
facet normal 0.093 0.472 0.877
outer loop
vertex 87.1 13.7 45.6
vertex 61.8 16.1 47
vertex 86.6 11.2 47
endloop
endfacet
facet normal 0.091 0.431 0.898
outer loop
vertex 87.1 13.7 45.6
vertex 62.3 18.7 45.7
vertex 61.8 16.1 47
endloop
endfacet
facet normal 0.136 0.463 0.876
outer loop
vertex 87.1 13.7 45.6
vertex 86.6 11.2 47
vertex 87.7 12.2 46.3
endloop
endfacet
facet normal 0.052 0.467 0.883
outer loop
vertex 25.5 13.5 52.1
vertex 24.4 12.3 52.8
vertex 25.1 10.9 53.5
endloop
endfacet
facet normal 0.093 0.461 0.883
outer loop
vertex 50.3 8.5 52.1
vertex 25.1 10.9 53.5
vertex 49.9 5.9 53.5
endloop
endfacet
facet normal 0.093 0.461 0.883
outer loop
vertex 50.3 8.5 52.1
vertex 25.5 13.5 52.1
vertex 25.1 10.9 53.5
endloop
endfacet
facet normal 0.114 0.457 0.882
outer loop
vertex 50.3 8.5 52.1
vertex 49.9 5.9 53.5
vertex 50.9 7 52.8
endloop
endfacet
facet normal 0.098 0.433 0.896
outer loop
vertex 26.7 19.6 48.9
vertex 25.6 18.4 49.6
vertex 26.3 17 50.2
endloop
endfacet
facet normal 0.087 0.432 0.898
outer loop
vertex 51.6 14.6 48.9
vertex 26.3 17 50.2
vertex 51.1 12 50.2
endloop
endfacet
facet normal 0.087 0.435 0.896
outer loop
vertex 51.6 14.6 48.9
vertex 26.7 19.6 48.9
vertex 26.3 17 50.2
endloop
endfacet
facet normal 0.05 0.439 0.897
outer loop
vertex 51.6 14.6 48.9
vertex 51.1 12 50.2
vertex 52.2 13.1 49.6
endloop
endfacet
facet normal 0.068 0.452 0.89
outer loop
vertex 28 25.6 45.7
vertex 26.8 24.6 46.3
vertex 27.6 23.1 47
endloop
endfacet
facet normal 0.093 0.458 0.884
outer loop
vertex 52.8 20.7 45.6
vertex 27.6 23.1 47
vertex 52.3 18.1 47
endloop
endfacet
facet normal 0.092 0.448 0.889
outer loop
vertex 52.8 20.7 45.6
vertex 28 25.6 45.7
vertex 27.6 23.1 47
endloop
endfacet
facet normal 0.107 0.455 0.884
outer loop
vertex 52.8 20.7 45.6
vertex 52.3 18.1 47
vertex 53.4 19.2 46.3
endloop
endfacet
facet normal 0.107 0.455 0.884
outer loop
vertex 63.5 24.8 42.4
vertex 62.4 23.7 43.1
vertex 63 22.2 43.8
endloop
endfacet
facet normal 0.093 0.461 0.883
outer loop
vertex 88.3 19.8 42.4
vertex 63 22.2 43.8
vertex 87.9 17.2 43.8
endloop
endfacet
facet normal 0.092 0.458 0.884
outer loop
vertex 88.3 19.8 42.4
vertex 63.5 24.8 42.4
vertex 63 22.2 43.8
endloop
endfacet
facet normal 0.114 0.457 0.882
outer loop
vertex 88.3 19.8 42.4
vertex 87.9 17.2 43.8
vertex 88.9 18.3 43.1
endloop
endfacet
facet normal 0.118 0.443 0.889
outer loop
vertex 54.3 38.1 36.6
vertex 52.4 36.8 37.5
vertex 52 35.1 38.4
endloop
endfacet
facet normal 0.121 0.441 0.889
outer loop
vertex 54.3 38.1 36.6
vertex 52 35.1 38.4
vertex 53.4 32.9 39.3
endloop
endfacet
facet normal 0.084 0.448 0.89
outer loop
vertex 63.5 31 39.3
vertex 54.3 38.1 36.6
vertex 53.4 32.9 39.3
endloop
endfacet
facet normal 0.105 0.457 0.883
outer loop
vertex 64.4 36.2 36.5
vertex 63.5 31 39.3
vertex 65.4 32.3 38.4
endloop
endfacet
facet normal 0.095 0.459 0.883
outer loop
vertex 64.4 36.2 36.5
vertex 54.3 38.1 36.6
vertex 63.5 31 39.3
endloop
endfacet
facet normal 0.024 0.443 0.896
outer loop
vertex 64.4 36.2 36.5
vertex 65.4 32.3 38.4
vertex 65.8 34.1 37.5
endloop
endfacet
facet normal 0.123 0.466 0.876
outer loop
vertex 29.3 31.7 42.4
vertex 28.1 30.7 43.1
vertex 28.8 29.2 43.8
endloop
endfacet
facet normal 0.096 0.475 0.875
outer loop
vertex 54 26.7 42.4
vertex 28.8 29.2 43.8
vertex 53.6 24.2 43.8
endloop
endfacet
facet normal 0.095 0.472 0.877
outer loop
vertex 54 26.7 42.4
vertex 29.3 31.7 42.4
vertex 28.8 29.2 43.8
endloop
endfacet
facet normal 0.089 0.476 0.875
outer loop
vertex 54 26.7 42.4
vertex 53.6 24.2 43.8
vertex 54.6 25.3 43.1
endloop
endfacet
facet normal 0.08 0.477 0.875
outer loop
vertex -8.8 20.4 52.1
vertex -9.9 19.3 52.8
vertex -9.2 17.9 53.5
endloop
endfacet
facet normal 0.093 0.464 0.881
outer loop
vertex 15.9 15.5 52.1
vertex -9.2 17.9 53.5
vertex 15.6 12.9 53.5
endloop
endfacet
facet normal 0.094 0.475 0.875
outer loop
vertex 15.9 15.5 52.1
vertex -8.8 20.4 52.1
vertex -9.2 17.9 53.5
endloop
endfacet
facet normal 0.141 0.457 0.878
outer loop
vertex 15.9 15.5 52.1
vertex 15.6 12.9 53.5
vertex 16.7 14.1 52.7
endloop
endfacet
facet normal 0.144 0.425 0.894
outer loop
vertex -7.6 26.5 48.9
vertex -8.7 25.4 49.6
vertex -8 23.9 50.2
endloop
endfacet
facet normal 0.089 0.448 0.889
outer loop
vertex 17.2 21.5 48.9
vertex -8 23.9 50.2
vertex 16.8 19 50.2
endloop
endfacet
facet normal 0.088 0.435 0.896
outer loop
vertex 17.2 21.5 48.9
vertex -7.6 26.5 48.9
vertex -8 23.9 50.2
endloop
endfacet
facet normal 0.123 0.442 0.888
outer loop
vertex 17.2 21.5 48.9
vertex 16.8 19 50.2
vertex 17.9 20.1 49.5
endloop
endfacet
facet normal 0.107 0.455 0.884
outer loop
vertex -43.1 27.4 52.1
vertex -44.2 26.3 52.8
vertex -43.6 24.8 53.5
endloop
endfacet
facet normal 0.093 0.464 0.881
outer loop
vertex -18.4 22.4 52.1
vertex -43.6 24.8 53.5
vertex -18.7 19.8 53.5
endloop
endfacet
facet normal 0.093 0.458 0.884
outer loop
vertex -18.4 22.4 52.1
vertex -43.1 27.4 52.1
vertex -43.6 24.8 53.5
endloop
endfacet
facet normal 0.141 0.457 0.878
outer loop
vertex -18.4 22.4 52.1
vertex -18.7 19.8 53.5
vertex -17.6 21 52.7
endloop
endfacet
facet normal 0.144 0.425 0.894
outer loop
vertex -41.9 33.5 48.9
vertex -43 32.4 49.6
vertex -42.3 30.9 50.2
endloop
endfacet
facet normal 0.088 0.435 0.896
outer loop
vertex -17.1 28.5 48.9
vertex -42.3 30.9 50.2
vertex -17.5 25.9 50.2
endloop
endfacet
facet normal 0.088 0.435 0.896
outer loop
vertex -17.1 28.5 48.9
vertex -41.9 33.5 48.9
vertex -42.3 30.9 50.2
endloop
endfacet
facet normal 0.098 0.433 0.896
outer loop
vertex -17.1 28.5 48.9
vertex -17.5 25.9 50.2
vertex -16.4 27.1 49.5
endloop
endfacet
facet normal 0.028 0.457 0.889
outer loop
vertex -6.3 32.6 45.7
vertex -7.4 31.5 46.3
vertex -6.8 30.1 47
endloop
endfacet
facet normal 0.095 0.472 0.877
outer loop
vertex 18.5 27.6 45.6
vertex -6.8 30.1 47
vertex 18 25.1 47
endloop
endfacet
facet normal 0.093 0.445 0.891
outer loop
vertex 18.5 27.6 45.6
vertex -6.3 32.6 45.7
vertex -6.8 30.1 47
endloop
endfacet
facet normal 0.136 0.463 0.876
outer loop
vertex 18.5 27.6 45.6
vertex 18 25.1 47
vertex 19.1 26.1 46.3
endloop
endfacet
facet normal 0.079 0.447 0.891
outer loop
vertex -40.6 39.5 45.7
vertex -41.7 38.5 46.3
vertex -41.1 37 47
endloop
endfacet
facet normal 0.093 0.461 0.883
outer loop
vertex -15.9 34.6 45.6
vertex -41.1 37 47
vertex -16.3 32 47
endloop
endfacet
facet normal 0.092 0.445 0.891
outer loop
vertex -15.9 34.6 45.6
vertex -40.6 39.5 45.7
vertex -41.1 37 47
endloop
endfacet
facet normal 0.092 0.461 0.883
outer loop
vertex -15.9 34.6 45.6
vertex -16.3 32 47
vertex -15.1 33.1 46.3
endloop
endfacet
facet normal 0.136 0.463 0.876
outer loop
vertex -77.4 34.3 52.1
vertex -78.5 33.3 52.8
vertex -77.9 31.8 53.5
endloop
endfacet
facet normal 0.095 0.475 0.875
outer loop
vertex -52.6 29.3 52.1
vertex -77.9 31.8 53.5
vertex -53 26.8 53.5
endloop
endfacet
facet normal 0.095 0.472 0.877
outer loop
vertex -52.6 29.3 52.1
vertex -77.4 34.3 52.1
vertex -77.9 31.8 53.5
endloop
endfacet
facet normal 0.089 0.476 0.875
outer loop
vertex -52.6 29.3 52.1
vertex -53 26.8 53.5
vertex -52 27.9 52.8
endloop
endfacet
facet normal 0.123 0.442 0.888
outer loop
vertex -76.2 40.4 48.9
vertex -77.3 39.3 49.6
vertex -76.6 37.9 50.2
endloop
endfacet
facet normal 0.09 0.448 0.889
outer loop
vertex -51.4 35.4 48.9
vertex -76.6 37.9 50.2
vertex -51.8 32.9 50.2
endloop
endfacet
facet normal 0.09 0.448 0.889
outer loop
vertex -51.4 35.4 48.9
vertex -76.2 40.4 48.9
vertex -76.6 37.9 50.2
endloop
endfacet
facet normal 0.027 0.458 0.889
outer loop
vertex -51.4 35.4 48.9
vertex -51.8 32.9 50.2
vertex -50.7 34 49.6
endloop
endfacet
facet normal 0.028 0.457 0.889
outer loop
vertex -74.9 46.5 45.7
vertex -76 45.4 46.3
vertex -75.4 44 47
endloop
endfacet
facet normal 0.095 0.472 0.877
outer loop
vertex -50.1 41.5 45.6
vertex -75.4 44 47
vertex -50.6 39 47
endloop
endfacet
facet normal 0.093 0.445 0.891
outer loop
vertex -50.1 41.5 45.6
vertex -74.9 46.5 45.7
vertex -75.4 44 47
endloop
endfacet
facet normal 0.136 0.463 0.876
outer loop
vertex -50.1 41.5 45.6
vertex -50.6 39 47
vertex -49.5 40 46.3
endloop
endfacet
facet normal 0.107 0.455 0.884
outer loop
vertex -5.1 38.7 42.4
vertex -6.2 37.6 43.1
vertex -5.6 36.1 43.8
endloop
endfacet
facet normal 0.093 0.475 0.875
outer loop
vertex 19.7 33.7 42.4
vertex -5.6 36.1 43.8
vertex 19.3 31.2 43.8
endloop
endfacet
facet normal 0.092 0.458 0.884
outer loop
vertex 19.7 33.7 42.4
vertex -5.1 38.7 42.4
vertex -5.6 36.1 43.8
endloop
endfacet
facet normal 0.145 0.466 0.873
outer loop
vertex 19.7 33.7 42.4
vertex 19.3 31.2 43.8
vertex 20.3 32.2 43.1
endloop
endfacet
facet normal 0.136 0.463 0.876
outer loop
vertex -39.4 45.6 42.4
vertex -40.5 44.6 43.1
vertex -39.9 43.1 43.8
endloop
endfacet
facet normal 0.093 0.461 0.883
outer loop
vertex -14.7 40.7 42.4
vertex -39.9 43.1 43.8
vertex -15.1 38.1 43.8
endloop
endfacet
facet normal 0.094 0.472 0.877
outer loop
vertex -14.7 40.7 42.4
vertex -39.4 45.6 42.4
vertex -39.9 43.1 43.8
endloop
endfacet
facet normal 0.092 0.461 0.883
outer loop
vertex -14.7 40.7 42.4
vertex -15.1 38.1 43.8
vertex -13.9 39.2 43.1
endloop
endfacet
facet normal 0.107 0.455 0.884
outer loop
vertex -73.7 52.6 42.4
vertex -74.8 51.5 43.1
vertex -74.2 50 43.8
endloop
endfacet
facet normal 0.093 0.475 0.875
outer loop
vertex -48.9 47.6 42.4
vertex -74.2 50 43.8
vertex -49.3 45.1 43.8
endloop
endfacet
facet normal 0.092 0.458 0.884
outer loop
vertex -48.9 47.6 42.4
vertex -73.7 52.6 42.4
vertex -74.2 50 43.8
endloop
endfacet
facet normal 0.145 0.466 0.873
outer loop
vertex -48.9 47.6 42.4
vertex -49.3 45.1 43.8
vertex -48.3 46.1 43.1
endloop
endfacet
facet normal 0.09 0.449 0.889
outer loop
vertex -45.4 58.4 36.6
vertex -47.3 57 37.5
vertex -47.7 55.3 38.4
endloop
endfacet
facet normal 0.111 0.436 0.893
outer loop
vertex -45.4 58.4 36.6
vertex -47.7 55.3 38.4
vertex -46.3 53.1 39.3
endloop
endfacet
facet normal 0.083 0.441 0.894
outer loop
vertex -36.2 51.2 39.3
vertex -45.4 58.4 36.6
vertex -46.3 53.1 39.3
endloop
endfacet
facet normal 0.105 0.457 0.883
outer loop
vertex -35.3 56.4 36.5
vertex -36.2 51.2 39.3
vertex -34.3 52.5 38.4
endloop
endfacet
facet normal 0.1 0.458 0.883
outer loop
vertex -35.3 56.4 36.5
vertex -45.4 58.4 36.6
vertex -36.2 51.2 39.3
endloop
endfacet
facet normal 0.024 0.443 0.896
outer loop
vertex -35.3 56.4 36.5
vertex -34.3 52.5 38.4
vertex -33.9 54.3 37.5
endloop
endfacet
facet normal -0.214 -0.964 0.161
outer loop
vertex 23.5 -60.1 -32.5
vertex 23.2 -59.9 -31.7
vertex 23.2 -60.1 -32.9
endloop
endfacet
facet normal 0 -1 0
outer loop
vertex 23.8 -60.1 -33.2
vertex 23.5 -60.1 -32.5
vertex 23.2 -60.1 -32.9
endloop
endfacet
facet normal 0 -0.832 -0.555
outer loop
vertex 23.8 -59.6 -34.2
vertex 24 -59.8 -33.9
vertex 23.2 -59.8 -33.9
endloop
endfacet
facet normal -0.092 -0.734 -0.673
outer loop
vertex 23.6 -59.3 -34.5
vertex 23.8 -59.6 -34.2
vertex 23.2 -59.8 -33.9
endloop
endfacet
facet normal -0.26 -0.65 -0.715
outer loop
vertex 23.4 -59 -34.7
vertex 23.6 -59.3 -34.5
vertex 23.2 -59.8 -33.9
endloop
endfacet
facet normal -0.432 -0.864 -0.259
outer loop
vertex 23.5 -60.1 -33.4
vertex 23.2 -60.1 -32.9
vertex 23.2 -59.8 -33.9
endloop
endfacet
facet normal 0.22 -0.918 -0.33
outer loop
vertex 23.5 -60.1 -33.4
vertex 24 -59.8 -33.9
vertex 23.8 -60.1 -33.2
endloop
endfacet
facet normal 0 -1 0
outer loop
vertex 23.5 -60.1 -33.4
vertex 23.8 -60.1 -33.2
vertex 23.2 -60.1 -32.9
endloop
endfacet
facet normal 0 -0.857 -0.514
outer loop
vertex 23.5 -60.1 -33.4
vertex 23.2 -59.8 -33.9
vertex 24 -59.8 -33.9
endloop
endfacet
facet normal 0 -0.707 -0.707
outer loop
vertex -44.8 -45.4 -34.5
vertex -44.5 -45.2 -34.7
vertex -44.7 -46 -33.9
endloop
endfacet
facet normal -0.158 -0.711 -0.685
outer loop
vertex -45.2 -45.6 -34.2
vertex -44.8 -45.4 -34.5
vertex -44.7 -46 -33.9
endloop
endfacet
facet normal -0.342 -0.799 -0.495
outer loop
vertex -45.4 -45.7 -33.9
vertex -45.2 -45.6 -34.2
vertex -44.7 -46 -33.9
endloop
endfacet
facet normal -0.943 -0.236 0.236
outer loop
vertex -45.1 -46.2 -32.5
vertex -45.3 -46.1 -33.2
vertex -45.2 -46.3 -33
endloop
endfacet
facet normal -0.236 -0.943 0.236
outer loop
vertex -44.7 -46.1 -31.7
vertex -45.1 -46.2 -32.5
vertex -45.2 -46.3 -33
endloop
endfacet
facet normal -0.744 -0.62 -0.248
outer loop
vertex -45.2 -46.3 -33
vertex -45.3 -46.1 -33.2
vertex -45.4 -45.7 -33.9
endloop
endfacet
facet normal -0.349 -0.814 -0.465
outer loop
vertex -45.2 -46.3 -33
vertex -45.4 -45.7 -33.9
vertex -44.7 -46 -33.9
endloop
endfacet
facet normal -0.474 -0.813 0.339
outer loop
vertex -119 -13.9 -0.2
vertex -118.4 -14.5 -0.8
vertex -118 -14.4 0
endloop
endfacet
facet normal -0.994 -0.053 0.093
outer loop
vertex -119.8 -12.1 -1.1
vertex -119.8 -12.8 -1.5
vertex -119.7 -13.1 -0.6
endloop
endfacet
facet normal -0.522 -0.852 0.027
outer loop
vertex -119.4 -13.9 -1.2
vertex -118.6 -14.4 -1.5
vertex -118.4 -14.5 -0.8
endloop
endfacet
facet normal -0.566 -0.793 0.226
outer loop
vertex -119.4 -13.9 -1.2
vertex -118.4 -14.5 -0.8
vertex -119 -13.9 -0.2
endloop
endfacet
facet normal -0.581 -0.767 -0.272
outer loop
vertex -119.4 -13.9 -1.2
vertex -118.8 -14 -2.2
vertex -118.6 -14.4 -1.5
endloop
endfacet
facet normal -0.787 -0.531 0.315
outer loop
vertex -119.4 -13.9 -1.2
vertex -119 -13.9 -0.2
vertex -119.7 -13.1 -0.6
endloop
endfacet
facet normal -0.939 -0.344 -0.01
outer loop
vertex -119.4 -13.9 -1.2
vertex -119.7 -13.1 -0.6
vertex -119.8 -12.8 -1.5
endloop
endfacet
facet normal -0.519 -0.684 -0.513
outer loop
vertex -107.6 17.4 -56.2
vertex -104.5 16.7 -58.4
vertex -101.5 14.8 -58.9
endloop
endfacet
facet normal -0.517 -0.695 -0.499
outer loop
vertex -110.5 16.9 -52.5
vertex -107.6 17.4 -56.2
vertex -101.5 14.8 -58.9
endloop
endfacet
facet normal -0.517 -0.69 -0.506
outer loop
vertex -112.1 14.3 -47.6
vertex -45.4 -45.7 -33.9
vertex -118.8 -14 -2.2
endloop
endfacet
facet normal -0.514 -0.688 -0.512
outer loop
vertex -112.1 14.3 -47.6
vertex -101.5 14.8 -58.9
vertex -45.4 -45.7 -33.9
endloop
endfacet
facet normal -0.529 -0.666 -0.526
outer loop
vertex -112.1 14.3 -47.6
vertex -110.5 16.9 -52.5
vertex -101.5 14.8 -58.9
endloop
endfacet
facet normal -0.199 -0.888 0.414
outer loop
vertex -15.3 -25.2 18.4
vertex -18.2 -27.3 12.5
vertex -8.4 -26.7 18.5
endloop
endfacet
facet normal -0.177 -0.871 0.459
outer loop
vertex -10.5 -19.1 30.8
vertex 4.7 -24.4 26.6
vertex 9.2 -23.1 30.8
endloop
endfacet
facet normal -0.176 -0.87 0.461
outer loop
vertex -10.5 -19.1 30.8
vertex -12.1 -21 26.6
vertex 4.7 -24.4 26.6
endloop
endfacet
facet normal -0.164 -0.828 0.537
outer loop
vertex -12.9 -22 24.5
vertex -1.8 -26.8 20.5
vertex 2.7 -25.1 24.5
endloop
endfacet
facet normal -0.156 -0.82 0.551
outer loop
vertex -12.9 -22 24.5
vertex -14.6 -24.3 20.6
vertex -1.8 -26.8 20.5
endloop
endfacet
facet normal -0.099 -0.43 -0.898
outer loop
vertex 30.6 -37 -41
vertex 30.1 -39.6 -39.7
vertex 29.5 -38 -40.4
endloop
endfacet
facet normal -0.087 -0.432 -0.898
outer loop
vertex 51.5 -41.2 -41
vertex 51 -43.8 -39.7
vertex 30.1 -39.6 -39.7
endloop
endfacet
facet normal -0.087 -0.432 -0.898
outer loop
vertex 51.5 -41.2 -41
vertex 30.1 -39.6 -39.7
vertex 30.6 -37 -41
endloop
endfacet
facet normal -0.099 -0.43 -0.898
outer loop
vertex 51.5 -41.2 -41
vertex 52.1 -42.8 -40.3
vertex 51 -43.8 -39.7
endloop
endfacet
facet normal -0.147 -0.442 -0.885
outer loop
vertex 31.9 -30.9 -44.3
vertex 31.3 -33.5 -42.9
vertex 30.7 -31.9 -43.6
endloop
endfacet
facet normal -0.089 -0.445 -0.891
outer loop
vertex 52.7 -35.2 -44.2
vertex 52.2 -37.7 -42.9
vertex 31.3 -33.5 -42.9
endloop
endfacet
facet normal -0.09 -0.456 -0.885
outer loop
vertex 52.7 -35.2 -44.2
vertex 31.3 -33.5 -42.9
vertex 31.9 -30.9 -44.3
endloop
endfacet
facet normal -0.079 -0.447 -0.891
outer loop
vertex 52.7 -35.2 -44.2
vertex 53.3 -36.7 -43.5
vertex 52.2 -37.7 -42.9
endloop
endfacet
facet normal -0.038 -0.48 -0.876
outer loop
vertex 33.2 -24.8 -47.5
vertex 32.5 -27.3 -46.1
vertex 32 -25.8 -46.9
endloop
endfacet
facet normal -0.096 -0.466 -0.88
outer loop
vertex 54 -29.1 -47.5
vertex 53.3 -31.6 -46.1
vertex 32.5 -27.3 -46.1
endloop
endfacet
facet normal -0.096 -0.466 -0.88
outer loop
vertex 54 -29.1 -47.5
vertex 32.5 -27.3 -46.1
vertex 33.2 -24.8 -47.5
endloop
endfacet
facet normal -0.121 -0.459 -0.88
outer loop
vertex 54 -29.1 -47.5
vertex 54.6 -30.6 -46.8
vertex 53.3 -31.6 -46.1
endloop
endfacet
facet normal -0.047 -0.438 -0.898
outer loop
vertex 34.4 -18.7 -50.7
vertex 33.8 -21.3 -49.4
vertex 33.2 -19.8 -50.1
endloop
endfacet
facet normal -0.089 -0.443 -0.892
outer loop
vertex 55.2 -23 -50.7
vertex 54.6 -25.5 -49.4
vertex 33.8 -21.3 -49.4
endloop
endfacet
facet normal -0.089 -0.429 -0.899
outer loop
vertex 55.2 -23 -50.7
vertex 33.8 -21.3 -49.4
vertex 34.4 -18.7 -50.7
endloop
endfacet
facet normal -0.074 -0.446 -0.892
outer loop
vertex 55.2 -23 -50.7
vertex 55.8 -24.5 -50
vertex 54.6 -25.5 -49.4
endloop
endfacet
facet normal -0.128 -0.437 -0.89
outer loop
vertex -63.5 -18 -41
vertex -64 -20.5 -39.7
vertex -64.6 -18.9 -40.4
endloop
endfacet
facet normal -0.087 -0.432 -0.898
outer loop
vertex -42.6 -22.1 -41
vertex -43.1 -24.7 -39.7
vertex -64 -20.5 -39.7
endloop
endfacet
facet normal -0.087 -0.446 -0.891
outer loop
vertex -42.6 -22.1 -41
vertex -64 -20.5 -39.7
vertex -63.5 -18 -41
endloop
endfacet
facet normal -0.099 -0.43 -0.898
outer loop
vertex -42.6 -22.1 -41
vertex -42 -23.7 -40.3
vertex -43.1 -24.7 -39.7
endloop
endfacet
facet normal -0.096 -0.457 -0.884
outer loop
vertex -62.2 -11.8 -44.3
vertex -62.7 -14.4 -42.9
vertex -63.4 -12.9 -43.6
endloop
endfacet
facet normal -0.089 -0.443 -0.892
outer loop
vertex -41.3 -16.1 -44.2
vertex -41.9 -18.6 -42.9
vertex -62.7 -14.4 -42.9
endloop
endfacet
facet normal -0.09 -0.459 -0.884
outer loop
vertex -41.3 -16.1 -44.2
vertex -62.7 -14.4 -42.9
vertex -62.2 -11.8 -44.3
endloop
endfacet
facet normal -0.083 -0.444 -0.892
outer loop
vertex -41.3 -16.1 -44.2
vertex -40.8 -17.6 -43.5
vertex -41.9 -18.6 -42.9
endloop
endfacet
facet normal -0.038 -0.48 -0.876
outer loop
vertex -60.9 -5.8 -47.5
vertex -61.6 -8.3 -46.1
vertex -62.1 -6.8 -46.9
endloop
endfacet
facet normal -0.094 -0.469 -0.878
outer loop
vertex -40.1 -10 -47.5
vertex -40.7 -12.5 -46.1
vertex -61.6 -8.3 -46.1
endloop
endfacet
facet normal -0.094 -0.466 -0.88
outer loop
vertex -40.1 -10 -47.5
vertex -61.6 -8.3 -46.1
vertex -60.9 -5.8 -47.5
endloop
endfacet
facet normal -0.128 -0.461 -0.878
outer loop
vertex -40.1 -10 -47.5
vertex -39.5 -11.5 -46.8
vertex -40.7 -12.5 -46.1
endloop
endfacet
facet normal -0.074 -0.446 -0.892
outer loop
vertex -59.7 0.3 -50.7
vertex -60.3 -2.2 -49.4
vertex -60.9 -0.7 -50.1
endloop
endfacet
facet normal -0.089 -0.429 -0.899
outer loop
vertex -38.9 -3.9 -50.7
vertex -39.5 -6.5 -49.4
vertex -60.3 -2.2 -49.4
endloop
endfacet
facet normal -0.089 -0.443 -0.892
outer loop
vertex -38.9 -3.9 -50.7
vertex -60.3 -2.2 -49.4
vertex -59.7 0.3 -50.7
endloop
endfacet
facet normal -0.093 -0.428 -0.899
outer loop
vertex -38.9 -3.9 -50.7
vertex -38.3 -5.5 -50
vertex -39.5 -6.5 -49.4
endloop
endfacet
facet normal 0.923 -0.372 0.101
outer loop
vertex 114.1 -16.2 -47.9
vertex 121.9 22.6 24
vertex 121.5 22.8 28.4
endloop
endfacet
facet normal 0.994 -0.003 -0.106
outer loop
vertex 113.6 -15.8 -52.6
vertex 121.9 22.6 24
vertex 114.1 -16.2 -47.9
endloop
endfacet
facet normal 0.897 -0.422 -0.131
outer loop
vertex 113.6 -15.8 -52.6
vertex 114.1 -16.2 -47.9
vertex 111.6 -19.4 -54.7
endloop
endfacet
facet normal 0.857 -0.199 -0.475
outer loop
vertex 110.6 -17.5 -57.3
vertex 113.6 -15.8 -52.6
vertex 111.6 -19.4 -54.7
endloop
endfacet
facet normal 0.563 -0.608 -0.56
outer loop
vertex 106.9 -18.5 -60.4
vertex 111.6 -19.4 -54.7
vertex 103.8 -21 -60.8
endloop
endfacet
facet normal 0.634 -0.487 -0.6
outer loop
vertex 106.9 -18.5 -60.4
vertex 110.6 -17.5 -57.3
vertex 111.6 -19.4 -54.7
endloop
endfacet
facet normal 0.376 -0.328 -0.867
outer loop
vertex 102.5 -18 -62.5
vertex 106.9 -18.5 -60.4
vertex 103.8 -21 -60.8
endloop
endfacet
facet normal 0.099 -0.5 -0.86
outer loop
vertex 97.3 -18.5 -63
vertex 103.8 -21 -60.8
vertex 96.9 -20.3 -62
endloop
endfacet
facet normal 0.128 -0.446 -0.886
outer loop
vertex 97.3 -18.5 -63
vertex 102.5 -18 -62.5
vertex 103.8 -21 -60.8
endloop
endfacet
facet normal 0.745 -0.625 0.232
outer loop
vertex 121.9 22.6 24
vertex 113.6 -15.8 -52.6
vertex 114.3 -13.7 -49.2
endloop
endfacet
facet normal 0.835 0.451 -0.317
outer loop
vertex 121.9 23.4 23.6
vertex 114.3 -13.7 -49.2
vertex 113.9 -13.1 -49.4
endloop
endfacet
facet normal 0.996 -0.041 -0.083
outer loop
vertex 121.9 23.4 23.6
vertex 121.9 22.6 24
vertex 114.3 -13.7 -49.2
endloop
endfacet
facet normal 0.585 0.698 -0.413
outer loop
vertex 121.6 25.9 27.4
vertex 121.9 23.4 23.6
vertex 113.9 -13.1 -49.4
endloop
endfacet
facet normal 0.3 0.836 -0.459
outer loop
vertex 120.6 24.3 23.2
vertex 113.9 -13.1 -49.4
vertex 112.5 -14.9 -53.6
endloop
endfacet
facet normal 0.62 0.673 -0.404
outer loop
vertex 120.6 24.3 23.2
vertex 121.6 25.9 27.4
vertex 113.9 -13.1 -49.4
endloop
endfacet
facet normal -0.167 -0.88 0.444
outer loop
vertex 96.9 -20.3 -62
vertex 103.8 -21 -60.8
vertex 111.6 -19.4 -54.7
endloop
endfacet
facet normal -0.182 -0.862 0.473
outer loop
vertex 114.1 -16.2 -47.9
vertex 96.9 -20.3 -62
vertex 111.6 -19.4 -54.7
endloop
endfacet
facet normal -0.181 -0.879 0.44
outer loop
vertex 8.5 2.1 -53.7
vertex 96.9 -20.3 -62
vertex 10.2 2.2 -52.8
endloop
endfacet
facet normal -0.171 -0.869 0.465
outer loop
vertex 107.4 31.3 39.1
vertex 117.9 27.2 35.3
vertex 112.1 30 38.4
endloop
endfacet
facet normal -0.171 -0.869 0.465
outer loop
vertex 107.4 31.3 39.1
vertex 121.5 22.8 28.4
vertex 117.9 27.2 35.3
endloop
endfacet
facet normal -0.18 -0.882 0.436
outer loop
vertex -7.2 5.3 -53.7
vertex 8.5 2.1 -53.7
vertex 7 2.9 -52.7
endloop
endfacet
facet normal -0.179 -0.872 0.456
outer loop
vertex -7.2 5.3 -53.7
vertex 7 2.9 -52.7
vertex -5.4 5.4 -52.8
endloop
endfacet
facet normal -0.191 -0.875 0.445
outer loop
vertex 34 16.4 -16.9
vertex 32.8 16 -18.2
vertex 96.9 -20.3 -62
endloop
endfacet
facet normal -0.174 -0.868 0.465
outer loop
vertex 26.4 14.5 -23.4
vertex 96.9 -20.3 -62
vertex 32.8 16 -18.2
endloop
endfacet
facet normal -0.176 -0.87 0.461
outer loop
vertex 26.4 14.5 -23.4
vertex 11.2 7.4 -42.6
vertex 10.2 2.2 -52.8
endloop
endfacet
facet normal -0.177 -0.87 0.461
outer loop
vertex 26.4 14.5 -23.4
vertex 10.2 2.2 -52.8
vertex 96.9 -20.3 -62
endloop
endfacet
facet normal -0.179 -0.865 0.47
outer loop
vertex 26.9 15.7 -21
vertex 26.4 14.5 -23.4
vertex 32.8 16 -18.2
endloop
endfacet
facet normal -0.172 -0.868 0.467
outer loop
vertex 37.8 18.5 -11.6
vertex 34 16.4 -16.9
vertex 96.9 -20.3 -62
endloop
endfacet
facet normal -0.052 -0.915 0.4
outer loop
vertex 37.8 18.5 -11.6
vertex 36.6 18 -12.9
vertex 34 16.4 -16.9
endloop
endfacet
facet normal -0.174 -0.868 0.465
outer loop
vertex 37.8 18.5 -11.6
vertex 96.9 -20.3 -62
vertex 114.1 -16.2 -47.9
endloop
endfacet
facet normal -0.23 -0.843 0.487
outer loop
vertex 36.6 18 -12.9
vertex 33.3 17.4 -15.5
vertex 34 16.4 -16.9
endloop
endfacet
facet normal -0.171 -0.87 0.462
outer loop
vertex -4.4 10.3 -43
vertex 7 2.9 -52.7
vertex 8.4 8.1 -42.4
endloop
endfacet
facet normal -0.18 -0.872 0.455
outer loop
vertex -4.4 10.3 -43
vertex -5.4 5.4 -52.8
vertex 7 2.9 -52.7
endloop
endfacet
facet normal -0.127 -0.876 0.466
outer loop
vertex 38.7 20.5 -7.6
vertex 37.1 19.4 -10.1
vertex 37.8 18.5 -11.6
endloop
endfacet
facet normal -0.177 -0.869 0.462
outer loop
vertex 39.9 21 -6.2
vertex 114.1 -16.2 -47.9
vertex 121.5 22.8 28.4
endloop
endfacet
facet normal -0.172 -0.867 0.468
outer loop
vertex 39.9 21 -6.2
vertex 37.8 18.5 -11.6
vertex 114.1 -16.2 -47.9
endloop
endfacet
facet normal -0.194 -0.859 0.473
outer loop
vertex 39.9 21 -6.2
vertex 38.7 20.5 -7.6
vertex 37.8 18.5 -11.6
endloop
endfacet
facet normal -0.174 -0.875 0.451
outer loop
vertex 39.2 23.2 -2.2
vertex 39 21.9 -4.8
vertex 39.9 21 -6.2
endloop
endfacet
facet normal -0.173 -0.874 0.453
outer loop
vertex 40.4 23.7 -0.8
vertex 39.9 21 -6.2
vertex 121.5 22.8 28.4
endloop
endfacet
facet normal -0.164 -0.876 0.453
outer loop
vertex 40.4 23.7 -0.8
vertex 39.2 23.2 -2.2
vertex 39.9 21 -6.2
endloop
endfacet
facet normal -0.175 -0.87 0.46
outer loop
vertex 40.4 23.7 -0.8
vertex 121.5 22.8 28.4
vertex 107.4 31.3 39.1
endloop
endfacet
facet normal -0.269 -0.861 0.431
outer loop
vertex 38.8 26.2 3.2
vertex 39.6 24.6 0.5
vertex 40.4 23.7 -0.8
endloop
endfacet
facet normal -0.18 -0.866 0.467
outer loop
vertex 39.2 27.4 5.6
vertex 40.4 23.7 -0.8
vertex 107.4 31.3 39.1
endloop
endfacet
facet normal -0.191 -0.865 0.464
outer loop
vertex 39.2 27.4 5.6
vertex 38.8 26.2 3.2
vertex 40.4 23.7 -0.8
endloop
endfacet
facet normal -0.171 -0.869 0.464
outer loop
vertex 1.2 19.6 -23.5
vertex -4.4 10.3 -43
vertex 8.4 8.1 -42.4
endloop
endfacet
facet normal -0.178 -0.869 0.462
outer loop
vertex 1.2 19.6 -23.5
vertex 11.2 7.4 -42.6
vertex 26.4 14.5 -23.4
endloop
endfacet
facet normal -0.185 -0.869 0.459
outer loop
vertex 1.2 19.6 -23.5
vertex 8.4 8.1 -42.4
vertex 11.2 7.4 -42.6
endloop
endfacet
facet normal -0.215 -0.856 0.47
outer loop
vertex 1.2 19.6 -23.5
vertex -5.8 11.2 -42
vertex -4.4 10.3 -43
endloop
endfacet
facet normal -0.151 -0.877 0.456
outer loop
vertex 0.5 20.5 -22
vertex -5.8 11.2 -42
vertex 1.2 19.6 -23.5
endloop
endfacet
facet normal -0.149 -0.872 0.467
outer loop
vertex 36.5 30.7 10.9
vertex 36 29.5 8.5
vertex 39.2 27.4 5.6
endloop
endfacet
facet normal -0.174 -0.873 0.455
outer loop
vertex 36.5 30.7 10.9
vertex 39.2 27.4 5.6
vertex 107.4 31.3 39.1
endloop
endfacet
facet normal -0.172 -0.862 0.477
outer loop
vertex -4.5 23.6 -18.2
vertex 0.5 20.5 -22
vertex 1.6 21 -20.7
endloop
endfacet
facet normal -0.148 -0.874 0.463
outer loop
vertex -4.5 23.6 -18.2
vertex -7.4 11.1 -42.7
vertex -5.8 11.2 -42
endloop
endfacet
facet normal -0.187 -0.867 0.462
outer loop
vertex -4.5 23.6 -18.2
vertex -5.8 11.2 -42
vertex 0.5 20.5 -22
endloop
endfacet
facet normal -0.152 -0.873 0.463
outer loop
vertex -5.2 24.2 -17.3
vertex -7.4 11.1 -42.7
vertex -4.5 23.6 -18.2
endloop
endfacet
facet normal -0.192 -0.874 0.446
outer loop
vertex 31 34 15
vertex 29.8 33.6 13.7
vertex 36.5 30.7 10.9
endloop
endfacet
facet normal -0.175 -0.872 0.458
outer loop
vertex 30.2 34.9 16.5
vertex 36.5 30.7 10.9
vertex 107.4 31.3 39.1
endloop
endfacet
facet normal -0.224 -0.884 0.411
outer loop
vertex 30.2 34.9 16.5
vertex 31 34 15
vertex 36.5 30.7 10.9
endloop
endfacet
facet normal -0.199 -0.869 0.453
outer loop
vertex -7.2 27 -12.8
vertex -5.2 24.2 -17.3
vertex -4.6 25 -15.5
endloop
endfacet
facet normal -0.28 -0.848 0.451
outer loop
vertex -7.9 27.6 -12
vertex -7.8 10.7 -43.7
vertex -7.4 11.1 -42.7
endloop
endfacet
facet normal -0.257 -0.868 0.425
outer loop
vertex -7.9 27.6 -12
vertex -5.2 24.2 -17.3
vertex -7.2 27 -12.8
endloop
endfacet
facet normal -0.183 -0.867 0.463
outer loop
vertex -7.9 27.6 -12
vertex -7.4 11.1 -42.7
vertex -5.2 24.2 -17.3
endloop
endfacet
facet normal -0.196 -0.87 0.452
outer loop
vertex -8.6 30.2 -7.3
vertex -7.9 27.6 -12
vertex -7.3 28.4 -10.2
endloop
endfacet
facet normal -0.138 -0.88 0.454
outer loop
vertex -8.4 33.6 -0.7
vertex -8.2 31.4 -4.9
vertex -7.6 32.7 -2.2
endloop
endfacet
facet normal -0.159 -0.878 0.453
outer loop
vertex -6.3 36 4.6
vertex -7.2 34.1 0.6
vertex -5.6 35.1 3.1
endloop
endfacet
facet normal -0.115 -0.887 0.447
outer loop
vertex -6.3 36 4.6
vertex -8.4 33.6 -0.7
vertex -7.2 34.1 0.6
endloop
endfacet
facet normal -0.182 -0.871 0.456
outer loop
vertex -1.4 38.6 11.2
vertex 5.1 38.6 13.8
vertex 4.3 39.5 15.2
endloop
endfacet
facet normal -0.189 -0.861 0.472
outer loop
vertex -2.4 38.3 10.3
vertex -5.2 36.5 5.9
vertex -2.3 37.4 8.7
endloop
endfacet
facet normal -0.104 -0.895 0.433
outer loop
vertex -2.4 38.3 10.3
vertex -6.3 36 4.6
vertex -5.2 36.5 5.9
endloop
endfacet
facet normal -0.255 -0.8 0.543
outer loop
vertex -1.4 38.6 11.2
vertex 4.3 39.5 15.2
vertex 5.5 40 16.5
endloop
endfacet
facet normal -0.176 -0.87 0.46
outer loop
vertex -97.2 19.1 -62
vertex -8.6 6.1 -52.7
vertex -7.8 10.7 -43.7
endloop
endfacet
facet normal -0.176 -0.874 0.453
outer loop
vertex -97.2 19.1 -62
vertex -7.2 5.3 -53.7
vertex -8.6 6.1 -52.7
endloop
endfacet
facet normal -0.173 -0.873 0.457
outer loop
vertex -97.2 19.1 -62
vertex -7.9 27.6 -12
vertex -8.6 30.2 -7.3
endloop
endfacet
facet normal -0.176 -0.869 0.463
outer loop
vertex -97.2 19.1 -62
vertex -7.8 10.7 -43.7
vertex -7.9 27.6 -12
endloop
endfacet
facet normal -0.176 -0.867 0.466
outer loop
vertex -97.2 19.1 -62
vertex 96.9 -20.3 -62
vertex 8.5 2.1 -53.7
endloop
endfacet
facet normal -0.176 -0.863 0.473
outer loop
vertex -97.2 19.1 -62
vertex 8.5 2.1 -53.7
vertex -7.2 5.3 -53.7
endloop
endfacet
facet normal -0.177 -0.869 0.463
outer loop
vertex -111.4 29.5 -47.9
vertex -97.2 19.1 -62
vertex -8.6 30.2 -7.3
endloop
endfacet
facet normal -0.18 -0.869 0.46
outer loop
vertex -111.4 29.5 -47.9
vertex -103.8 21.1 -60.8
vertex -97.2 19.1 -62
endloop
endfacet
facet normal -0.158 -0.867 0.472
outer loop
vertex -111.4 29.5 -47.9
vertex -110.3 25.6 -54.7
vertex -103.8 21.1 -60.8
endloop
endfacet
facet normal -0.173 -0.867 0.468
outer loop
vertex -86.7 70.7 39.1
vertex -6.3 36 4.6
vertex -2.4 38.3 10.3
endloop
endfacet
facet normal -0.169 -0.863 0.476
outer loop
vertex -86.7 70.7 39.1
vertex -2.4 38.3 10.3
vertex -1.4 38.6 11.2
endloop
endfacet
facet normal -0.176 -0.869 0.463
outer loop
vertex -86.7 70.7 39.1
vertex -8.4 33.6 -0.7
vertex -6.3 36 4.6
endloop
endfacet
facet normal -0.177 -0.87 0.46
outer loop
vertex -86.7 70.7 39.1
vertex -1.4 38.6 11.2
vertex 5.5 40 16.5
endloop
endfacet
facet normal -0.176 -0.869 0.461
outer loop
vertex -103.8 66.6 24.9
vertex -111.4 29.5 -47.9
vertex -8.6 30.2 -7.3
endloop
endfacet
facet normal -0.176 -0.869 0.463
outer loop
vertex -103.8 66.6 24.9
vertex -8.4 33.6 -0.7
vertex -86.7 70.7 39.1
endloop
endfacet
facet normal -0.182 -0.875 0.449
outer loop
vertex -103.8 66.6 24.9
vertex -8.2 31.4 -4.9
vertex -8.4 33.6 -0.7
endloop
endfacet
facet normal -0.175 -0.869 0.464
outer loop
vertex -103.8 66.6 24.9
vertex -8.6 30.2 -7.3
vertex -8.2 31.4 -4.9
endloop
endfacet
facet normal -0.193 -0.864 0.465
outer loop
vertex -98 70.9 35.3
vertex -102.6 68.7 29.3
vertex -103.8 66.6 24.9
endloop
endfacet
facet normal -0.173 -0.866 0.469
outer loop
vertex -98 70.9 35.3
vertex -86.7 70.7 39.1
vertex -91.6 71.3 38.4
endloop
endfacet
facet normal -0.169 -0.874 0.455
outer loop
vertex -98 70.9 35.3
vertex -103.8 66.6 24.9
vertex -86.7 70.7 39.1
endloop
endfacet
facet normal -0.176 -0.868 0.464
outer loop
vertex -86.7 70.7 39.1
vertex 30.2 34.9 16.5
vertex 107.4 31.3 39.1
endloop
endfacet
facet normal -0.18 -0.874 0.451
outer loop
vertex -86.7 70.7 39.1
vertex 5.5 40 16.5
vertex 30.2 34.9 16.5
endloop
endfacet
facet normal -0.177 -0.867 0.465
outer loop
vertex -4.5 23.6 -18.2
vertex 26.9 15.7 -21
vertex 32.8 16 -18.2
endloop
endfacet
facet normal -0.176 -0.865 0.471
outer loop
vertex -4.5 23.6 -18.2
vertex 1.6 21 -20.7
vertex 26.9 15.7 -21
endloop
endfacet
facet normal -0.18 -0.883 0.433
outer loop
vertex -7.2 27 -12.8
vertex 33.3 17.4 -15.5
vertex 36.6 18 -12.9
endloop
endfacet
facet normal -0.173 -0.864 0.473
outer loop
vertex -7.2 27 -12.8
vertex -4.6 25 -15.5
vertex 33.3 17.4 -15.5
endloop
endfacet
facet normal -0.172 -0.856 0.487
outer loop
vertex -8.6 30.2 -7.3
vertex 37.1 19.4 -10.1
vertex 38.7 20.5 -7.6
endloop
endfacet
facet normal -0.177 -0.87 0.46
outer loop
vertex -8.6 30.2 -7.3
vertex -7.3 28.4 -10.2
vertex 37.1 19.4 -10.1
endloop
endfacet
facet normal -0.176 -0.87 0.46
outer loop
vertex 39.6 24.6 0.5
vertex -5.6 35.1 3.1
vertex -7.2 34.1 0.6
endloop
endfacet
facet normal -0.175 -0.869 0.463
outer loop
vertex 39.6 24.6 0.5
vertex 38.8 26.2 3.2
vertex -5.6 35.1 3.1
endloop
endfacet
facet normal -0.178 -0.875 0.451
outer loop
vertex -7.6 32.7 -2.2
vertex 39 21.9 -4.8
vertex 39.2 23.2 -2.2
endloop
endfacet
facet normal -0.176 -0.871 0.459
outer loop
vertex -7.6 32.7 -2.2
vertex -8.2 31.4 -4.9
vertex 39 21.9 -4.8
endloop
endfacet
facet normal -0.175 -0.87 0.461
outer loop
vertex 39.2 27.4 5.6
vertex -2.3 37.4 8.7
vertex -5.2 36.5 5.9
endloop
endfacet
facet normal -0.179 -0.88 0.44
outer loop
vertex 39.2 27.4 5.6
vertex 36 29.5 8.5
vertex -2.3 37.4 8.7
endloop
endfacet
facet normal -0.179 -0.876 0.448
outer loop
vertex 36.5 30.7 10.9
vertex 5.1 38.6 13.8
vertex -1.4 38.6 11.2
endloop
endfacet
facet normal -0.172 -0.861 0.479
outer loop
vertex 36.5 30.7 10.9
vertex 29.8 33.6 13.7
vertex 5.1 38.6 13.8
endloop
endfacet
facet normal 0.996 -0.003 0.091
outer loop
vertex 121.6 25.9 27.4
vertex 121.5 22.8 28.4
vertex 121.9 22.6 24
endloop
endfacet
facet normal 0.882 -0.018 0.471
outer loop
vertex 119.9 28.3 31.6
vertex 117.9 27.2 35.3
vertex 121.5 22.8 28.4
endloop
endfacet
facet normal 0.939 0.078 0.335
outer loop
vertex 119.9 28.3 31.6
vertex 121.5 22.8 28.4
vertex 121.6 25.9 27.4
endloop
endfacet
facet normal 0.776 0.351 0.524
outer loop
vertex 116.7 30.3 35
vertex 117.9 27.2 35.3
vertex 119.9 28.3 31.6
endloop
endfacet
facet normal 0.571 0.374 0.731
outer loop
vertex 112.7 32.6 36.6
vertex 112.1 30 38.4
vertex 117.9 27.2 35.3
endloop
endfacet
facet normal 0.487 0.269 0.831
outer loop
vertex 112.7 32.6 36.6
vertex 117.9 27.2 35.3
vertex 116.7 30.3 35
endloop
endfacet
facet normal 0.25 0.438 0.864
outer loop
vertex 107.7 33.1 38.1
vertex 107.4 31.3 39.1
vertex 112.1 30 38.4
endloop
endfacet
facet normal 0.295 0.497 0.816
outer loop
vertex 107.7 33.1 38.1
vertex 112.1 30 38.4
vertex 112.7 32.6 36.6
endloop
endfacet
facet normal 0.119 -0.288 -0.95
outer loop
vertex 102.5 -18 -62.5
vertex 97.3 -18.5 -63
vertex 97.4 -17.8 -63.2
endloop
endfacet
facet normal 0.141 0.316 -0.938
outer loop
vertex 102.5 -18 -62.5
vertex 97.4 -17.8 -63.2
vertex 97.6 -17 -62.9
endloop
endfacet
facet normal 0.196 0.677 -0.71
outer loop
vertex 102.5 -18 -62.5
vertex 97.6 -17 -62.9
vertex 97.7 -16.4 -62.3
endloop
endfacet
facet normal 0.438 0.315 -0.842
outer loop
vertex 108.2 -17.1 -59.2
vertex 106.9 -18.5 -60.4
vertex 102.5 -18 -62.5
endloop
endfacet
facet normal 0.627 0.082 -0.775
outer loop
vertex 110.6 -17.5 -57.3
vertex 106.9 -18.5 -60.4
vertex 108.2 -17.1 -59.2
endloop
endfacet
facet normal 0.814 0.404 -0.417
outer loop
vertex 113.6 -15.8 -52.6
vertex 113.9 -13.1 -49.4
vertex 114.3 -13.7 -49.2
endloop
endfacet
facet normal 0.774 0.447 -0.449
outer loop
vertex 112.5 -14.9 -53.6
vertex 113.9 -13.1 -49.4
vertex 113.6 -15.8 -52.6
endloop
endfacet
facet normal 0.591 0.485 -0.644
outer loop
vertex 112.5 -14.9 -53.6
vertex 110.6 -17.5 -57.3
vertex 108.2 -17.1 -59.2
endloop
endfacet
facet normal 0.761 0.278 -0.586
outer loop
vertex 112.5 -14.9 -53.6
vertex 113.6 -15.8 -52.6
vertex 110.6 -17.5 -57.3
endloop
endfacet
facet normal -0.095 -0.467 -0.879
outer loop
vertex -96.8 20.8 -63
vertex 97.3 -18.5 -63
vertex 96.9 -20.3 -62
endloop
endfacet
facet normal -0.099 -0.487 -0.868
outer loop
vertex -96.8 20.8 -63
vertex 96.9 -20.3 -62
vertex -97.2 19.1 -62
endloop
endfacet
facet normal 0.229 0.763 -0.604
outer loop
vertex 97.7 -16.4 -62.3
vertex 108.2 -17.1 -59.2
vertex 102.5 -18 -62.5
endloop
endfacet
facet normal 0.201 0.85 -0.488
outer loop
vertex 97.7 -16.4 -62.3
vertex 112.5 -14.9 -53.6
vertex 108.2 -17.1 -59.2
endloop
endfacet
facet normal 0.305 0.863 -0.402
outer loop
vertex 116.6 30.6 33.7
vertex 121.6 25.9 27.4
vertex 120.6 24.3 23.2
endloop
endfacet
facet normal 0.174 0.866 -0.469
outer loop
vertex 9.3 5.2 -55.3
vertex 11 5.4 -54.3
vertex 97.7 -16.4 -62.3
endloop
endfacet
facet normal 0.244 0.92 -0.306
outer loop
vertex 107.8 33.7 36
vertex 112.7 32.6 36.6
vertex 116.6 30.6 33.7
endloop
endfacet
facet normal 0.189 0.872 -0.451
outer loop
vertex 107.8 33.7 36
vertex 116.6 30.6 33.7
vertex 120.6 24.3 23.2
endloop
endfacet
facet normal 0.169 0.845 -0.507
outer loop
vertex -4.7 8.6 -54.3
vertex 7.7 6 -54.5
vertex 9.3 5.2 -55.3
endloop
endfacet
facet normal 0.178 0.87 -0.46
outer loop
vertex -6.3 8.4 -55.3
vertex -4.7 8.6 -54.3
vertex 9.3 5.2 -55.3
endloop
endfacet
facet normal 0.176 0.87 -0.461
outer loop
vertex 27.4 17.8 -24.6
vertex 34.1 19.1 -19.6
vertex 97.7 -16.4 -62.3
endloop
endfacet
facet normal 0.174 0.871 -0.46
outer loop
vertex 27.4 17.8 -24.6
vertex 11 5.4 -54.3
vertex 12 9.9 -45.4
endloop
endfacet
facet normal 0.176 0.87 -0.461
outer loop
vertex 27.4 17.8 -24.6
vertex 97.7 -16.4 -62.3
vertex 11 5.4 -54.3
endloop
endfacet
facet normal 0.199 0.857 -0.475
outer loop
vertex 25.9 17.8 -25.3
vertex 12 9.9 -45.4
vertex 11.8 10.5 -44.4
endloop
endfacet
facet normal 0.185 0.864 -0.467
outer loop
vertex 25.9 17.8 -25.3
vertex 11.8 10.5 -44.4
vertex 10.3 11.2 -43.7
endloop
endfacet
facet normal 0.228 0.842 -0.489
outer loop
vertex 25.9 17.8 -25.3
vertex 27.4 17.8 -24.6
vertex 12 9.9 -45.4
endloop
endfacet
facet normal 0.192 0.856 -0.48
outer loop
vertex 27.3 19 -22.5
vertex 34.1 19.1 -19.6
vertex 27.4 17.8 -24.6
endloop
endfacet
facet normal 0.185 0.861 -0.474
outer loop
vertex 37.9 21.2 -14.3
vertex 34.1 19.1 -19.6
vertex 34.2 20.4 -17.2
endloop
endfacet
facet normal 0.171 0.868 -0.467
outer loop
vertex 37.9 21.2 -14.3
vertex 97.7 -16.4 -62.3
vertex 34.1 19.1 -19.6
endloop
endfacet
facet normal 0.181 0.871 -0.457
outer loop
vertex 37.9 21.2 -14.3
vertex 112.5 -14.9 -53.6
vertex 97.7 -16.4 -62.3
endloop
endfacet
facet normal 0.177 0.869 -0.462
outer loop
vertex -3.8 13.6 -44.6
vertex 8.7 11 -44.7
vertex 7.7 6 -54.5
endloop
endfacet
facet normal 0.175 0.869 -0.464
outer loop
vertex -3.8 13.6 -44.6
vertex 7.7 6 -54.5
vertex -4.7 8.6 -54.3
endloop
endfacet
facet normal 0.176 0.869 -0.462
outer loop
vertex 40.4 24.1 -7.8
vertex 120.6 24.3 23.2
vertex 112.5 -14.9 -53.6
endloop
endfacet
facet normal 0.18 0.871 -0.458
outer loop
vertex 40.4 24.1 -7.8
vertex 112.5 -14.9 -53.6
vertex 37.9 21.2 -14.3
endloop
endfacet
facet normal 0.22 0.858 -0.464
outer loop
vertex 40.4 24.1 -7.8
vertex 38 22.5 -11.9
vertex 39.4 23.6 -9.2
endloop
endfacet
facet normal 0.237 0.85 -0.47
outer loop
vertex 40.4 24.1 -7.8
vertex 37.9 21.2 -14.3
vertex 38 22.5 -11.9
endloop
endfacet
facet normal 0.146 0.868 -0.475
outer loop
vertex 40 26.3 -3.9
vertex 40.4 24.1 -7.8
vertex 39.6 25 -6.4
endloop
endfacet
facet normal 0.177 0.869 -0.463
outer loop
vertex 41 26.8 -2.5
vertex 120.6 24.3 23.2
vertex 40.4 24.1 -7.8
endloop
endfacet
facet normal 0.218 0.859 -0.462
outer loop
vertex 41 26.8 -2.5
vertex 40.4 24.1 -7.8
vertex 40 26.3 -3.9
endloop
endfacet
facet normal 0.176 0.869 -0.462
outer loop
vertex 41 26.8 -2.5
vertex 107.8 33.7 36
vertex 120.6 24.3 23.2
endloop
endfacet
facet normal 0.148 0.868 -0.474
outer loop
vertex 40.1 29.9 2.9
vertex 41 26.8 -2.5
vertex 40.2 27.7 -1.1
endloop
endfacet
facet normal 0.143 0.869 -0.474
outer loop
vertex 40.1 29.9 2.9
vertex 40.2 27.7 -1.1
vertex 39.1 29.3 1.5
endloop
endfacet
facet normal 0.18 0.866 -0.467
outer loop
vertex 40.1 29.9 2.9
vertex 107.8 33.7 36
vertex 41 26.8 -2.5
endloop
endfacet
facet normal 0.176 0.869 -0.461
outer loop
vertex 2 22.7 -25.2
vertex 25.9 17.8 -25.3
vertex 10.3 11.2 -43.7
endloop
endfacet
facet normal 0.179 0.87 -0.46
outer loop
vertex 2 22.7 -25.2
vertex 10.3 11.2 -43.7
vertex 8.7 11 -44.7
endloop
endfacet
facet normal 0.131 0.882 -0.453
outer loop
vertex 2 22.7 -25.2
vertex -3.8 13.6 -44.6
vertex -5.4 14.3 -43.7
endloop
endfacet
facet normal 0.177 0.87 -0.461
outer loop
vertex 2 22.7 -25.2
vertex 8.7 11 -44.7
vertex -3.8 13.6 -44.6
endloop
endfacet
facet normal 0.188 0.864 -0.468
outer loop
vertex 1.1 23.6 -23.9
vertex 2 22.7 -25.2
vertex -5.4 14.3 -43.7
endloop
endfacet
facet normal 0.145 0.87 -0.471
outer loop
vertex 37.3 33.5 8.6
vertex 39.2 30.8 4.2
vertex 36.9 32.7 7
endloop
endfacet
facet normal 0.262 0.869 -0.42
outer loop
vertex 37.3 33.5 8.6
vertex 40.1 29.9 2.9
vertex 39.2 30.8 4.2
endloop
endfacet
facet normal 0.177 0.869 -0.462
outer loop
vertex 37.3 33.5 8.6
vertex 107.8 33.7 36
vertex 40.1 29.9 2.9
endloop
endfacet
facet normal 0.168 0.883 -0.439
outer loop
vertex 36.5 34.1 9.5
vertex 107.8 33.7 36
vertex 37.3 33.5 8.6
endloop
endfacet
facet normal 0.205 0.879 -0.43
outer loop
vertex -3.8 26.7 -19.9
vertex 2.1 24.1 -22.4
vertex 1.1 23.6 -23.9
endloop
endfacet
facet normal 0.17 0.869 -0.464
outer loop
vertex -3.8 26.7 -19.9
vertex -5.4 14.3 -43.7
vertex -6.8 14.2 -44.4
endloop
endfacet
facet normal 0.171 0.869 -0.464
outer loop
vertex -3.8 26.7 -19.9
vertex 1.1 23.6 -23.9
vertex -5.4 14.3 -43.7
endloop
endfacet
facet normal 0.114 0.879 -0.463
outer loop
vertex -4.7 27.5 -18.6
vertex -3.8 26.7 -19.9
vertex -6.8 14.2 -44.4
endloop
endfacet
facet normal 0.195 0.879 -0.436
outer loop
vertex 31.7 37.2 13.6
vertex 36.5 34.1 9.5
vertex 30.6 36.7 12.1
endloop
endfacet
facet normal 0.175 0.872 -0.458
outer loop
vertex 30.7 38.1 14.9
vertex 107.8 33.7 36
vertex 36.5 34.1 9.5
endloop
endfacet
facet normal 0.137 0.861 -0.491
outer loop
vertex 30.7 38.1 14.9
vertex 36.5 34.1 9.5
vertex 31.7 37.2 13.6
endloop
endfacet
facet normal 0.165 0.868 -0.468
outer loop
vertex -6.5 30 -14.6
vertex -3.6 28.1 -17.1
vertex -4.7 27.5 -18.6
endloop
endfacet
facet normal 0.277 0.849 -0.45
outer loop
vertex -7.3 30.7 -13.6
vertex -6.8 14.2 -44.4
vertex -7.2 13.8 -45.4
endloop
endfacet
facet normal 0.186 0.869 -0.459
outer loop
vertex -7.3 30.7 -13.6
vertex -6.5 30 -14.6
vertex -4.7 27.5 -18.6
endloop
endfacet
facet normal 0.18 0.868 -0.462
outer loop
vertex -7.3 30.7 -13.6
vertex -4.7 27.5 -18.6
vertex -6.8 14.2 -44.4
endloop
endfacet
facet normal 0.075 0.872 -0.485
outer loop
vertex -8.3 33.9 -7.9
vertex -7.4 33.1 -9.2
vertex -6.9 31.5 -12
endloop
endfacet
facet normal 0.126 0.874 -0.469
outer loop
vertex -8.3 33.9 -7.9
vertex -6.9 31.5 -12
vertex -7.3 30.7 -13.6
endloop
endfacet
facet normal 0.111 0.882 -0.457
outer loop
vertex -7.3 35.9 -3.8
vertex -7.3 34.5 -6.5
vertex -8.3 33.9 -7.9
endloop
endfacet
facet normal 0.124 0.885 -0.448
outer loop
vertex -5.2 39.6 3.9
vertex -5.3 38.4 1.5
vertex -7.2 37.2 -1.4
endloop
endfacet
facet normal 0.183 0.863 -0.471
outer loop
vertex -1.4 41.7 9.3
vertex 4.9 42.6 13.4
vertex 5.8 41.7 12.1
endloop
endfacet
facet normal 0.198 0.858 -0.473
outer loop
vertex -1.4 41.7 9.3
vertex -1.5 40.4 6.9
vertex -5.2 39.6 3.9
endloop
endfacet
facet normal 0.162 0.882 -0.442
outer loop
vertex -1.4 41.7 9.3
vertex 6 43.1 14.8
vertex 4.9 42.6 13.4
endloop
endfacet
facet normal 0.176 0.868 -0.464
outer loop
vertex -96.4 22.9 -62.3
vertex -7.2 13.8 -45.4
vertex -8 9.1 -54.5
endloop
endfacet
facet normal 0.176 0.895 -0.41
outer loop
vertex -96.4 22.9 -62.3
vertex -8 9.1 -54.5
vertex -6.3 8.4 -55.3
endloop
endfacet
facet normal 0.176 0.869 -0.462
outer loop
vertex -96.4 22.9 -62.3
vertex -7.3 30.7 -13.6
vertex -7.2 13.8 -45.4
endloop
endfacet
facet normal 0.174 0.871 -0.459
outer loop
vertex -96.4 22.9 -62.3
vertex -8.3 33.9 -7.9
vertex -7.3 30.7 -13.6
endloop
endfacet
facet normal 0.176 0.87 -0.46
outer loop
vertex -96.4 22.9 -62.3
vertex 9.3 5.2 -55.3
vertex 97.7 -16.4 -62.3
endloop
endfacet
facet normal 0.176 0.856 -0.487
outer loop
vertex -96.4 22.9 -62.3
vertex -6.3 8.4 -55.3
vertex 9.3 5.2 -55.3
endloop
endfacet
facet normal 0.025 0.843 -0.537
outer loop
vertex -110.2 30.1 -53.4
vertex -104.3 25.4 -60.5
vertex -108.5 27.5 -57.4
endloop
endfacet
facet normal 0.177 0.869 -0.462
outer loop
vertex -109.2 32.3 -49.5
vertex -8.3 33.9 -7.9
vertex -96.4 22.9 -62.3
endloop
endfacet
facet normal 0.167 0.867 -0.469
outer loop
vertex -109.2 32.3 -49.5
vertex -96.4 22.9 -62.3
vertex -104.3 25.4 -60.5
endloop
endfacet
facet normal 0.077 0.86 -0.505
outer loop
vertex -109.2 32.3 -49.5
vertex -104.3 25.4 -60.5
vertex -110.2 30.1 -53.4
endloop
endfacet
facet normal 0.176 0.87 -0.461
outer loop
vertex -101 71.4 27.4
vertex -8.3 33.9 -7.9
vertex -109.2 32.3 -49.5
endloop
endfacet
facet normal 0.174 0.868 -0.466
outer loop
vertex -101 71.4 27.4
vertex -7.3 35.9 -3.8
vertex -8.3 33.9 -7.9
endloop
endfacet
facet normal 0.172 0.867 -0.468
outer loop
vertex -86.2 73.1 36
vertex -7.3 35.9 -3.8
vertex -101 71.4 27.4
endloop
endfacet
facet normal 0.177 0.87 -0.46
outer loop
vertex -86.2 73.1 36
vertex 6 43.1 14.8
vertex -1.4 41.7 9.3
endloop
endfacet
facet normal 0.176 0.869 -0.462
outer loop
vertex -86.2 73.1 36
vertex -1.4 41.7 9.3
vertex -5.2 39.6 3.9
endloop
endfacet
facet normal 0.177 0.87 -0.461
outer loop
vertex -86.2 73.1 36
vertex -5.2 39.6 3.9
vertex -7.2 37.2 -1.4
endloop
endfacet
facet normal 0.168 0.864 -0.475
outer loop
vertex -86.2 73.1 36
vertex -7.2 37.2 -1.4
vertex -7.3 35.9 -3.8
endloop
endfacet
facet normal 0.119 0.948 -0.294
outer loop
vertex -96.8 73.5 33
vertex -91.1 73.9 36.6
vertex -86.2 73.1 36
endloop
endfacet
facet normal 0.16 0.879 -0.45
outer loop
vertex -96.8 73.5 33
vertex -86.2 73.1 36
vertex -101 71.4 27.4
endloop
endfacet
facet normal 0.176 0.868 -0.463
outer loop
vertex -86.2 73.1 36
vertex 107.8 33.7 36
vertex 30.7 38.1 14.9
endloop
endfacet
facet normal 0.178 0.871 -0.458
outer loop
vertex -86.2 73.1 36
vertex 30.7 38.1 14.9
vertex 6 43.1 14.8
endloop
endfacet
facet normal 0.179 0.875 -0.45
outer loop
vertex -3.8 26.7 -19.9
vertex 34.1 19.1 -19.6
vertex 27.3 19 -22.5
endloop
endfacet
facet normal 0.171 0.857 -0.486
outer loop
vertex -3.8 26.7 -19.9
vertex 27.3 19 -22.5
vertex 2.1 24.1 -22.4
endloop
endfacet
facet normal 0.175 0.869 -0.463
outer loop
vertex -6.5 30 -14.6
vertex 37.9 21.2 -14.3
vertex 34.2 20.4 -17.2
endloop
endfacet
facet normal 0.176 0.871 -0.458
outer loop
vertex -6.5 30 -14.6
vertex 34.2 20.4 -17.2
vertex -3.6 28.1 -17.1
endloop
endfacet
facet normal 0.178 0.874 -0.453
outer loop
vertex 39.6 25 -6.4
vertex -7.3 34.5 -6.5
vertex -7.3 35.9 -3.8
endloop
endfacet
facet normal 0.174 0.862 -0.476
outer loop
vertex 39.6 25 -6.4
vertex -7.3 35.9 -3.8
vertex 40 26.3 -3.9
endloop
endfacet
facet normal 0.178 0.876 -0.449
outer loop
vertex -7.4 33.1 -9.2
vertex 39.4 23.6 -9.2
vertex 38 22.5 -11.9
endloop
endfacet
facet normal 0.175 0.868 -0.465
outer loop
vertex -7.4 33.1 -9.2
vertex 38 22.5 -11.9
vertex -6.9 31.5 -12
endloop
endfacet
facet normal 0.176 0.863 -0.473
outer loop
vertex 40.2 27.7 -1.1
vertex -7.2 37.2 -1.4
vertex -5.3 38.4 1.5
endloop
endfacet
facet normal 0.178 0.87 -0.46
outer loop
vertex 40.2 27.7 -1.1
vertex -5.3 38.4 1.5
vertex 39.1 29.3 1.5
endloop
endfacet
facet normal 0.176 0.875 -0.451
outer loop
vertex 39.2 30.8 4.2
vertex -5.2 39.6 3.9
vertex -1.5 40.4 6.9
endloop
endfacet
facet normal 0.177 0.876 -0.449
outer loop
vertex 39.2 30.8 4.2
vertex -1.5 40.4 6.9
vertex 36.9 32.7 7
endloop
endfacet
facet normal 0.177 0.872 -0.456
outer loop
vertex 36.5 34.1 9.5
vertex -1.4 41.7 9.3
vertex 5.8 41.7 12.1
endloop
endfacet
facet normal 0.174 0.866 -0.47
outer loop
vertex 36.5 34.1 9.5
vertex 5.8 41.7 12.1
vertex 30.6 36.7 12.1
endloop
endfacet
facet normal 0.998 0.03 0.059
outer loop
vertex 121.6 25.9 27.4
vertex 121.9 22.6 24
vertex 121.9 23.4 23.6
endloop
endfacet
facet normal 0.386 0.86 -0.335
outer loop
vertex 119.9 28.3 31.6
vertex 121.6 25.9 27.4
vertex 116.6 30.6 33.7
endloop
endfacet
facet normal 0.621 0.773 0.13
outer loop
vertex 116.6 30.6 33.7
vertex 116.7 30.3 35
vertex 119.9 28.3 31.6
endloop
endfacet
facet normal 0.286 0.585 0.759
outer loop
vertex 112.7 32.6 36.6
vertex 107.8 33.7 37.6
vertex 107.7 33.1 38.1
endloop
endfacet
facet normal 0.262 0.928 0.265
outer loop
vertex 112.7 32.6 36.6
vertex 107.9 33.9 36.8
vertex 107.8 33.7 37.6
endloop
endfacet
facet normal 0.242 0.934 -0.264
outer loop
vertex 112.7 32.6 36.6
vertex 107.8 33.7 36
vertex 107.9 33.9 36.8
endloop
endfacet
facet normal 0.537 0.83 0.15
outer loop
vertex 112.7 32.6 36.6
vertex 116.7 30.3 35
vertex 116.6 30.6 33.7
endloop
endfacet
facet normal 0.095 0.471 0.877
outer loop
vertex -86.3 72.4 38.1
vertex 107.4 31.3 39.1
vertex 107.7 33.1 38.1
endloop
endfacet
facet normal 0.099 0.487 0.868
outer loop
vertex -86.3 72.4 38.1
vertex -86.7 70.7 39.1
vertex 107.4 31.3 39.1
endloop
endfacet
facet normal -0.972 0.124 -0.199
outer loop
vertex -110.2 30.1 -53.4
vertex -111.4 29.5 -47.9
vertex -111 31.2 -48.8
endloop
endfacet
facet normal -0.976 0.081 -0.204
outer loop
vertex -110.2 30.1 -53.4
vertex -110.3 25.6 -54.7
vertex -111.4 29.5 -47.9
endloop
endfacet
facet normal -0.869 0.155 -0.47
outer loop
vertex -108.5 27.5 -57.4
vertex -110.3 25.6 -54.7
vertex -110.2 30.1 -53.4
endloop
endfacet
facet normal -0.758 -0.342 -0.555
outer loop
vertex -105.6 24.6 -60.5
vertex -103.8 21.1 -60.8
vertex -110.3 25.6 -54.7
endloop
endfacet
facet normal -0.781 -0.128 -0.611
outer loop
vertex -105.6 24.6 -60.5
vertex -110.3 25.6 -54.7
vertex -108.5 27.5 -57.4
endloop
endfacet
facet normal -0.469 -0.167 -0.868
outer loop
vertex -101.4 23.2 -62.5
vertex -103.8 21.1 -60.8
vertex -105.6 24.6 -60.5
endloop
endfacet
facet normal -0.287 -0.435 -0.854
outer loop
vertex -96.8 20.8 -63
vertex -97.2 19.1 -62
vertex -103.8 21.1 -60.8
endloop
endfacet
facet normal -0.292 -0.377 -0.879
outer loop
vertex -96.8 20.8 -63
vertex -103.8 21.1 -60.8
vertex -101.4 23.2 -62.5
endloop
endfacet
facet normal -0.952 0.256 0.167
outer loop
vertex -102.1 70.9 28
vertex -103.5 68.3 24
vertex -103.8 66.6 24.9
endloop
endfacet
facet normal -0.95 0.288 0.122
outer loop
vertex -102.1 70.9 28
vertex -103.8 66.6 24.9
vertex -102.6 68.7 29.3
endloop
endfacet
facet normal -0.806 0.313 0.503
outer loop
vertex -99.5 72.5 31.9
vertex -102.6 68.7 29.3
vertex -98 70.9 35.3
endloop
endfacet
facet normal -0.827 0.413 0.382
outer loop
vertex -99.5 72.5 31.9
vertex -102.1 70.9 28
vertex -102.6 68.7 29.3
endloop
endfacet
facet normal -0.584 0.605 0.542
outer loop
vertex -95.7 73.3 35.1
vertex -99.5 72.5 31.9
vertex -98 70.9 35.3
endloop
endfacet
facet normal -0.386 0.574 0.722
outer loop
vertex -91.1 73.9 36.6
vertex -98 70.9 35.3
vertex -91.6 71.3 38.4
endloop
endfacet
facet normal -0.331 0.389 0.86
outer loop
vertex -91.1 73.9 36.6
vertex -95.7 73.3 35.1
vertex -98 70.9 35.3
endloop
endfacet
facet normal -0.059 0.516 0.854
outer loop
vertex -86.3 72.4 38.1
vertex -91.6 71.3 38.4
vertex -86.7 70.7 39.1
endloop
endfacet
facet normal -0.074 0.577 0.813
outer loop
vertex -86.3 72.4 38.1
vertex -91.1 73.9 36.6
vertex -91.6 71.3 38.4
endloop
endfacet
facet normal -0.984 0.18 0.011
outer loop
vertex -111.4 29.5 -47.9
vertex -103.8 66.6 24.9
vertex -103.5 68.3 24
endloop
endfacet
facet normal -0.975 0.223 -0.013
outer loop
vertex -111 31.2 -48.8
vertex -111.4 29.5 -47.9
vertex -103.5 68.3 24
endloop
endfacet
facet normal -0.972 0.232 -0.023
outer loop
vertex 11.2 7.4 -42.6
vertex 11 5.4 -54.3
vertex 10.2 2.2 -52.8
endloop
endfacet
facet normal -0.961 0.274 -0.03
outer loop
vertex 11.2 7.4 -42.6
vertex 12 9.9 -45.4
vertex 11 5.4 -54.3
endloop
endfacet
facet normal 0.536 0.274 0.799
outer loop
vertex 8.5 2.1 -53.7
vertex 9.3 5.2 -55.3
vertex 7.7 6 -54.5
endloop
endfacet
facet normal 0.631 0.278 0.724
outer loop
vertex 8.5 2.1 -53.7
vertex 7.7 6 -54.5
vertex 7 2.9 -52.7
endloop
endfacet
facet normal -0.488 0.467 0.737
outer loop
vertex 10.2 2.2 -52.8
vertex 11 5.4 -54.3
vertex 9.3 5.2 -55.3
endloop
endfacet
facet normal -0.428 0.499 0.753
outer loop
vertex 10.2 2.2 -52.8
vertex 9.3 5.2 -55.3
vertex 8.5 2.1 -53.7
endloop
endfacet
facet normal 0.987 -0.149 -0.059
outer loop
vertex 7 2.9 -52.7
vertex 8.7 11 -44.7
vertex 8.4 8.1 -42.4
endloop
endfacet
facet normal 0.977 -0.215 0.01
outer loop
vertex 7 2.9 -52.7
vertex 7.7 6 -54.5
vertex 8.7 11 -44.7
endloop
endfacet
facet normal -0.972 0.056 -0.228
outer loop
vertex 11.2 7.4 -42.6
vertex 11.8 10.5 -44.4
vertex 12 9.9 -45.4
endloop
endfacet
facet normal -0.525 -0.349 -0.776
outer loop
vertex 11.2 7.4 -42.6
vertex 10.3 11.2 -43.7
vertex 11.8 10.5 -44.4
endloop
endfacet
facet normal -0.144 -0.306 -0.941
outer loop
vertex 8.4 8.1 -42.4
vertex 10.3 11.2 -43.7
vertex 11.2 7.4 -42.6
endloop
endfacet
facet normal 0.484 -0.574 -0.66
outer loop
vertex 8.4 8.1 -42.4
vertex 8.7 11 -44.7
vertex 10.3 11.2 -43.7
endloop
endfacet
facet normal -0.977 0.211 -0.006
outer loop
vertex -4.4 10.3 -43
vertex -4.7 8.6 -54.3
vertex -5.4 5.4 -52.8
endloop
endfacet
facet normal -0.984 0.179 -0.001
outer loop
vertex -4.4 10.3 -43
vertex -3.8 13.6 -44.6
vertex -4.7 8.6 -54.3
endloop
endfacet
facet normal 0.5 0.278 0.82
outer loop
vertex -7.2 5.3 -53.7
vertex -6.3 8.4 -55.3
vertex -8 9.1 -54.5
endloop
endfacet
facet normal 0.66 0.285 0.695
outer loop
vertex -7.2 5.3 -53.7
vertex -8 9.1 -54.5
vertex -8.6 6.1 -52.7
endloop
endfacet
facet normal -0.512 0.454 0.729
outer loop
vertex -5.4 5.4 -52.8
vertex -4.7 8.6 -54.3
vertex -6.3 8.4 -55.3
endloop
endfacet
facet normal -0.407 0.509 0.758
outer loop
vertex -5.4 5.4 -52.8
vertex -6.3 8.4 -55.3
vertex -7.2 5.3 -53.7
endloop
endfacet
facet normal 0.983 -0.186 0.008
outer loop
vertex -8.6 6.1 -52.7
vertex -7.2 13.8 -45.4
vertex -7.8 10.7 -43.7
endloop
endfacet
facet normal 0.982 -0.189 0.012
outer loop
vertex -8.6 6.1 -52.7
vertex -8 9.1 -54.5
vertex -7.2 13.8 -45.4
endloop
endfacet
facet normal -0.569 -0.338 -0.75
outer loop
vertex -5.8 11.2 -42
vertex -5.4 14.3 -43.7
vertex -3.8 13.6 -44.6
endloop
endfacet
facet normal -0.659 -0.228 -0.717
outer loop
vertex -5.8 11.2 -42
vertex -3.8 13.6 -44.6
vertex -4.4 10.3 -43
endloop
endfacet
facet normal 0.416 -0.498 -0.761
outer loop
vertex -7.4 11.1 -42.7
vertex -6.8 14.2 -44.4
vertex -5.4 14.3 -43.7
endloop
endfacet
facet normal 0.376 -0.482 -0.791
outer loop
vertex -7.4 11.1 -42.7
vertex -5.4 14.3 -43.7
vertex -5.8 11.2 -42
endloop
endfacet
facet normal 0.919 -0.311 -0.243
outer loop
vertex -7.8 10.7 -43.7
vertex -7.2 13.8 -45.4
vertex -6.8 14.2 -44.4
endloop
endfacet
facet normal 0.919 -0.311 -0.243
outer loop
vertex -7.8 10.7 -43.7
vertex -6.8 14.2 -44.4
vertex -7.4 11.1 -42.7
endloop
endfacet
facet normal -0.095 -0.402 -0.911
outer loop
vertex 1.6 21 -20.7
vertex 27.3 19 -22.5
vertex 26.9 15.7 -21
endloop
endfacet
facet normal -0.098 -0.466 -0.879
outer loop
vertex 1.6 21 -20.7
vertex 2.1 24.1 -22.4
vertex 27.3 19 -22.5
endloop
endfacet
facet normal 0.816 -0.408 -0.408
outer loop
vertex 0.5 20.5 -22
vertex 1.1 23.6 -23.9
vertex 2.1 24.1 -22.4
endloop
endfacet
facet normal 0.77 -0.398 -0.499
outer loop
vertex 0.5 20.5 -22
vertex 2.1 24.1 -22.4
vertex 1.6 21 -20.7
endloop
endfacet
facet normal 0.843 0.074 0.532
outer loop
vertex 1.2 19.6 -23.5
vertex 2 22.7 -25.2
vertex 1.1 23.6 -23.9
endloop
endfacet
facet normal 0.918 0.062 0.391
outer loop
vertex 1.2 19.6 -23.5
vertex 1.1 23.6 -23.9
vertex 0.5 20.5 -22
endloop
endfacet
facet normal -0.385 0.416 0.824
outer loop
vertex 26.4 14.5 -23.4
vertex 27.4 17.8 -24.6
vertex 25.9 17.8 -25.3
endloop
endfacet
facet normal -0.993 0.078 -0.092
outer loop
vertex 26.9 15.7 -21
vertex 27.3 19 -22.5
vertex 27.4 17.8 -24.6
endloop
endfacet
facet normal -0.951 0.305 0.046
outer loop
vertex 26.9 15.7 -21
vertex 27.4 17.8 -24.6
vertex 26.4 14.5 -23.4
endloop
endfacet
facet normal 0.09 0.461 0.883
outer loop
vertex 26.4 14.5 -23.4
vertex 2 22.7 -25.2
vertex 1.2 19.6 -23.5
endloop
endfacet
facet normal 0.108 0.508 0.854
outer loop
vertex 26.4 14.5 -23.4
vertex 25.9 17.8 -25.3
vertex 2 22.7 -25.2
endloop
endfacet
facet normal -0.094 -0.469 -0.878
outer loop
vertex -4.6 25 -15.5
vertex 34.2 20.4 -17.2
vertex 33.3 17.4 -15.5
endloop
endfacet
facet normal -0.091 -0.434 -0.897
outer loop
vertex -4.6 25 -15.5
vertex -3.6 28.1 -17.1
vertex 34.2 20.4 -17.2
endloop
endfacet
facet normal 0.793 -0.461 -0.397
outer loop
vertex -4.6 25 -15.5
vertex -4.7 27.5 -18.6
vertex -3.6 28.1 -17.1
endloop
endfacet
facet normal 0.95 -0.229 -0.215
outer loop
vertex -5.2 24.2 -17.3
vertex -4.7 27.5 -18.6
vertex -4.6 25 -15.5
endloop
endfacet
facet normal 0.845 0.097 0.525
outer loop
vertex -4.5 23.6 -18.2
vertex -3.8 26.7 -19.9
vertex -4.7 27.5 -18.6
endloop
endfacet
facet normal 0.817 0.1 0.568
outer loop
vertex -4.5 23.6 -18.2
vertex -4.7 27.5 -18.6
vertex -5.2 24.2 -17.3
endloop
endfacet
facet normal -0.703 0.516 0.49
outer loop
vertex 34 16.4 -16.9
vertex 34.1 19.1 -19.6
vertex 32.8 16 -18.2
endloop
endfacet
facet normal -0.999 0.051 0.014
outer loop
vertex 34 16.4 -16.9
vertex 34.2 20.4 -17.2
vertex 34.1 19.1 -19.6
endloop
endfacet
facet normal -0.891 0.011 -0.453
outer loop
vertex 33.3 17.4 -15.5
vertex 34.2 20.4 -17.2
vertex 34 16.4 -16.9
endloop
endfacet
facet normal 0.094 0.462 0.882
outer loop
vertex 32.8 16 -18.2
vertex -3.8 26.7 -19.9
vertex -4.5 23.6 -18.2
endloop
endfacet
facet normal 0.07 0.386 0.92
outer loop
vertex 32.8 16 -18.2
vertex 34.1 19.1 -19.6
vertex -3.8 26.7 -19.9
endloop
endfacet
facet normal -0.095 -0.479 -0.873
outer loop
vertex -7.3 28.4 -10.2
vertex 38 22.5 -11.9
vertex 37.1 19.4 -10.1
endloop
endfacet
facet normal -0.096 -0.49 -0.866
outer loop
vertex -7.3 28.4 -10.2
vertex -6.9 31.5 -12
vertex 38 22.5 -11.9
endloop
endfacet
facet normal 0.962 -0.247 -0.117
outer loop
vertex -7.9 27.6 -12
vertex -7.3 30.7 -13.6
vertex -6.9 31.5 -12
endloop
endfacet
facet normal 0.948 -0.243 -0.208
outer loop
vertex -7.9 27.6 -12
vertex -6.9 31.5 -12
vertex -7.3 28.4 -10.2
endloop
endfacet
facet normal 0.819 0.142 0.556
outer loop
vertex -7.2 27 -12.8
vertex -6.5 30 -14.6
vertex -7.3 30.7 -13.6
endloop
endfacet
facet normal 0.797 0.148 0.586
outer loop
vertex -7.2 27 -12.8
vertex -7.3 30.7 -13.6
vertex -7.9 27.6 -12
endloop
endfacet
facet normal -0.723 0.502 0.475
outer loop
vertex 37.8 18.5 -11.6
vertex 37.9 21.2 -14.3
vertex 36.6 18 -12.9
endloop
endfacet
facet normal -0.999 0.051 0.014
outer loop
vertex 37.8 18.5 -11.6
vertex 38 22.5 -11.9
vertex 37.9 21.2 -14.3
endloop
endfacet
facet normal -0.903 0.013 -0.429
outer loop
vertex 37.1 19.4 -10.1
vertex 38 22.5 -11.9
vertex 37.8 18.5 -11.6
endloop
endfacet
facet normal 0.103 0.494 0.863
outer loop
vertex 36.6 18 -12.9
vertex -6.5 30 -14.6
vertex -7.2 27 -12.8
endloop
endfacet
facet normal 0.068 0.376 0.924
outer loop
vertex 36.6 18 -12.9
vertex 37.9 21.2 -14.3
vertex -6.5 30 -14.6
endloop
endfacet
facet normal -0.087 -0.443 -0.892
outer loop
vertex -8.2 31.4 -4.9
vertex 39.6 25 -6.4
vertex 39 21.9 -4.8
endloop
endfacet
facet normal -0.087 -0.437 -0.895
outer loop
vertex -8.2 31.4 -4.9
vertex -7.3 34.5 -6.5
vertex 39.6 25 -6.4
endloop
endfacet
facet normal 0.81 -0.437 -0.391
outer loop
vertex -8.2 31.4 -4.9
vertex -8.3 33.9 -7.9
vertex -7.3 34.5 -6.5
endloop
endfacet
facet normal 0.988 -0.099 -0.115
outer loop
vertex -8.6 30.2 -7.3
vertex -8.3 33.9 -7.9
vertex -8.2 31.4 -4.9
endloop
endfacet
facet normal 0.829 0.023 0.559
outer loop
vertex -8.6 30.2 -7.3
vertex -7.4 33.1 -9.2
vertex -8.3 33.9 -7.9
endloop
endfacet
facet normal -0.814 0.364 0.452
outer loop
vertex 39.9 21 -6.2
vertex 40.4 24.1 -7.8
vertex 39.4 23.6 -9.2
endloop
endfacet
facet normal -0.756 0.427 0.496
outer loop
vertex 39.9 21 -6.2
vertex 39.4 23.6 -9.2
vertex 38.7 20.5 -7.6
endloop
endfacet
facet normal -0.888 -0.089 -0.45
outer loop
vertex 39.9 21 -6.2
vertex 39.6 25 -6.4
vertex 40.4 24.1 -7.8
endloop
endfacet
facet normal -0.863 -0.09 -0.497
outer loop
vertex 39 21.9 -4.8
vertex 39.6 25 -6.4
vertex 39.9 21 -6.2
endloop
endfacet
facet normal 0.11 0.512 0.852
outer loop
vertex 38.7 20.5 -7.6
vertex -7.4 33.1 -9.2
vertex -8.6 30.2 -7.3
endloop
endfacet
facet normal 0.089 0.441 0.893
outer loop
vertex 38.7 20.5 -7.6
vertex 39.4 23.6 -9.2
vertex -7.4 33.1 -9.2
endloop
endfacet
facet normal -0.092 -0.443 -0.892
outer loop
vertex -7.2 34.1 0.6
vertex 40.2 27.7 -1.1
vertex 39.6 24.6 0.5
endloop
endfacet
facet normal -0.103 -0.539 -0.836
outer loop
vertex -7.2 34.1 0.6
vertex -7.2 37.2 -1.4
vertex 40.2 27.7 -1.1
endloop
endfacet
facet normal 0.751 -0.358 -0.555
outer loop
vertex -8.4 33.6 -0.7
vertex -7.2 37.2 -1.4
vertex -7.2 34.1 0.6
endloop
endfacet
facet normal 0.949 -0.293 0.119
outer loop
vertex -8.4 33.6 -0.7
vertex -7.3 35.9 -3.8
vertex -7.2 37.2 -1.4
endloop
endfacet
facet normal 0.904 0.12 0.41
outer loop
vertex -7.6 32.7 -2.2
vertex -7.3 35.9 -3.8
vertex -8.4 33.6 -0.7
endloop
endfacet
facet normal -0.808 0.396 0.436
outer loop
vertex 40.4 23.7 -0.8
vertex 41 26.8 -2.5
vertex 40 26.3 -3.9
endloop
endfacet
facet normal -0.75 0.456 0.479
outer loop
vertex 40.4 23.7 -0.8
vertex 40 26.3 -3.9
vertex 39.2 23.2 -2.2
endloop
endfacet
facet normal -0.886 -0.079 -0.456
outer loop
vertex 40.4 23.7 -0.8
vertex 40.2 27.7 -1.1
vertex 41 26.8 -2.5
endloop
endfacet
facet normal -0.873 -0.08 -0.482
outer loop
vertex 39.6 24.6 0.5
vertex 40.2 27.7 -1.1
vertex 40.4 23.7 -0.8
endloop
endfacet
facet normal 0.089 0.439 0.894
outer loop
vertex 39.2 23.2 -2.2
vertex -7.3 35.9 -3.8
vertex -7.6 32.7 -2.2
endloop
endfacet
facet normal 0.095 0.46 0.883
outer loop
vertex 39.2 23.2 -2.2
vertex 40 26.3 -3.9
vertex -7.3 35.9 -3.8
endloop
endfacet
facet normal -0.084 -0.379 -0.921
outer loop
vertex -5.2 36.5 5.9
vertex 39.2 30.8 4.2
vertex 39.2 27.4 5.6
endloop
endfacet
facet normal -0.101 -0.539 -0.836
outer loop
vertex -5.2 36.5 5.9
vertex -5.2 39.6 3.9
vertex 39.2 30.8 4.2
endloop
endfacet
facet normal 0.778 -0.34 -0.528
outer loop
vertex -6.3 36 4.6
vertex -5.2 39.6 3.9
vertex -5.2 36.5 5.9
endloop
endfacet
facet normal 0.957 -0.274 0.097
outer loop
vertex -6.3 36 4.6
vertex -5.3 38.4 1.5
vertex -5.2 39.6 3.9
endloop
endfacet
facet normal 0.923 0.097 0.373
outer loop
vertex -5.6 35.1 3.1
vertex -5.3 38.4 1.5
vertex -6.3 36 4.6
endloop
endfacet
facet normal -0.83 0.328 0.452
outer loop
vertex 38.8 26.2 3.2
vertex 40.1 29.9 2.9
vertex 39.1 29.3 1.5
endloop
endfacet
facet normal -0.944 0.331 -0.008
outer loop
vertex 39.2 27.4 5.6
vertex 40.1 29.9 2.9
vertex 38.8 26.2 3.2
endloop
endfacet
facet normal -0.864 -0.192 -0.465
outer loop
vertex 39.2 27.4 5.6
vertex 39.2 30.8 4.2
vertex 40.1 29.9 2.9
endloop
endfacet
facet normal 0.084 0.429 0.9
outer loop
vertex 38.8 26.2 3.2
vertex -5.3 38.4 1.5
vertex -5.6 35.1 3.1
endloop
endfacet
facet normal 0.097 0.471 0.877
outer loop
vertex 38.8 26.2 3.2
vertex 39.1 29.3 1.5
vertex -5.3 38.4 1.5
endloop
endfacet
facet normal -0.086 -0.379 -0.921
outer loop
vertex -1.4 38.6 11.2
vertex 36.5 34.1 9.5
vertex 36.5 30.7 10.9
endloop
endfacet
facet normal -0.1 -0.52 -0.848
outer loop
vertex -1.4 38.6 11.2
vertex -1.4 41.7 9.3
vertex 36.5 34.1 9.5
endloop
endfacet
facet normal 0.679 -0.384 -0.626
outer loop
vertex -2.4 38.3 10.3
vertex -1.4 41.7 9.3
vertex -1.4 38.6 11.2
endloop
endfacet
facet normal 0.974 -0.214 0.076
outer loop
vertex -2.3 37.4 8.7
vertex -1.5 40.4 6.9
vertex -1.4 41.7 9.3
endloop
endfacet
facet normal 0.956 -0.226 0.187
outer loop
vertex -2.3 37.4 8.7
vertex -1.4 41.7 9.3
vertex -2.4 38.3 10.3
endloop
endfacet
facet normal -0.942 0.328 0.072
outer loop
vertex 36.5 30.7 10.9
vertex 37.3 33.5 8.6
vertex 36.9 32.7 7
endloop
endfacet
facet normal -0.955 0.293 0.052
outer loop
vertex 36.5 30.7 10.9
vertex 36.9 32.7 7
vertex 36 29.5 8.5
endloop
endfacet
facet normal -0.798 -0.229 -0.557
outer loop
vertex 36.5 30.7 10.9
vertex 36.5 34.1 9.5
vertex 37.3 33.5 8.6
endloop
endfacet
facet normal 0.106 0.491 0.865
outer loop
vertex 36 29.5 8.5
vertex -1.5 40.4 6.9
vertex -2.3 37.4 8.7
endloop
endfacet
facet normal 0.079 0.405 0.911
outer loop
vertex 36 29.5 8.5
vertex 36.9 32.7 7
vertex -1.5 40.4 6.9
endloop
endfacet
facet normal -0.09 -0.434 -0.896
outer loop
vertex 5.5 40 16.5
vertex 30.7 38.1 14.9
vertex 30.2 34.9 16.5
endloop
endfacet
facet normal -0.091 -0.468 -0.879
outer loop
vertex 5.5 40 16.5
vertex 6 43.1 14.8
vertex 30.7 38.1 14.9
endloop
endfacet
facet normal 0.78 -0.42 -0.463
outer loop
vertex 4.3 39.5 15.2
vertex 4.9 42.6 13.4
vertex 6 43.1 14.8
endloop
endfacet
facet normal 0.743 -0.41 -0.529
outer loop
vertex 4.3 39.5 15.2
vertex 6 43.1 14.8
vertex 5.5 40 16.5
endloop
endfacet
facet normal 0.848 0.095 0.522
outer loop
vertex 5.1 38.6 13.8
vertex 5.8 41.7 12.1
vertex 4.9 42.6 13.4
endloop
endfacet
facet normal 0.888 0.089 0.45
outer loop
vertex 5.1 38.6 13.8
vertex 4.9 42.6 13.4
vertex 4.3 39.5 15.2
endloop
endfacet
facet normal -0.802 0.378 0.462
outer loop
vertex 31 34 15
vertex 31.7 37.2 13.6
vertex 30.6 36.7 12.1
endloop
endfacet
facet normal -0.719 0.456 0.524
outer loop
vertex 31 34 15
vertex 30.6 36.7 12.1
vertex 29.8 33.6 13.7
endloop
endfacet
facet normal -0.829 -0.141 -0.541
outer loop
vertex 30.2 34.9 16.5
vertex 30.7 38.1 14.9
vertex 31.7 37.2 13.6
endloop
endfacet
facet normal -0.885 -0.01 -0.466
outer loop
vertex 30.2 34.9 16.5
vertex 31.7 37.2 13.6
vertex 31 34 15
endloop
endfacet
facet normal 0.097 0.462 0.882
outer loop
vertex 29.8 33.6 13.7
vertex 5.8 41.7 12.1
vertex 5.1 38.6 13.8
endloop
endfacet
facet normal 0.088 0.439 0.894
outer loop
vertex 29.8 33.6 13.7
vertex 30.6 36.7 12.1
vertex 5.8 41.7 12.1
endloop
endfacet
facet normal -0.047 -0.231 -0.972
outer loop
vertex 97.4 -17.8 -63.2
vertex -96.8 20.8 -63
vertex -96.6 21.6 -63.2
endloop
endfacet
facet normal -0.054 -0.267 -0.962
outer loop
vertex 97.4 -17.8 -63.2
vertex 97.3 -18.5 -63
vertex -96.8 20.8 -63
endloop
endfacet
facet normal 0.07 0.343 -0.937
outer loop
vertex 97.6 -17 -62.9
vertex -96.6 21.6 -63.2
vertex -96.5 22.4 -62.9
endloop
endfacet
facet normal 0.068 0.335 -0.94
outer loop
vertex 97.6 -17 -62.9
vertex 97.4 -17.8 -63.2
vertex -96.6 21.6 -63.2
endloop
endfacet
facet normal 0.151 0.747 -0.648
outer loop
vertex 97.7 -16.4 -62.3
vertex -96.5 22.4 -62.9
vertex -96.4 22.9 -62.3
endloop
endfacet
facet normal 0.14 0.688 -0.712
outer loop
vertex 97.7 -16.4 -62.3
vertex 97.6 -17 -62.9
vertex -96.5 22.4 -62.9
endloop
endfacet
facet normal 0.126 0.623 0.772
outer loop
vertex -86.2 73 37.6
vertex 107.7 33.1 38.1
vertex 107.8 33.7 37.6
endloop
endfacet
facet normal 0.126 0.623 0.772
outer loop
vertex -86.2 73 37.6
vertex -86.3 72.4 38.1
vertex 107.7 33.1 38.1
endloop
endfacet
facet normal 0.192 0.946 0.261
outer loop
vertex -86.2 73.2 36.8
vertex 107.8 33.7 37.6
vertex 107.9 33.9 36.8
endloop
endfacet
facet normal 0.193 0.952 0.238
outer loop
vertex -86.2 73.2 36.8
vertex -86.2 73 37.6
vertex 107.8 33.7 37.6
endloop
endfacet
facet normal 0.192 0.946 -0.261
outer loop
vertex -86.2 73.1 36
vertex 107.9 33.9 36.8
vertex 107.8 33.7 36
endloop
endfacet
facet normal 0.197 0.973 -0.122
outer loop
vertex -86.2 73.1 36
vertex -86.2 73.2 36.8
vertex 107.9 33.9 36.8
endloop
endfacet
facet normal -0.935 0.271 -0.227
outer loop
vertex -110.2 30.1 -53.4
vertex -111 31.2 -48.8
vertex -110.7 31.9 -49.2
endloop
endfacet
facet normal -0.322 0.523 -0.79
outer loop
vertex -104.3 25.4 -60.5
vertex -105.6 24.6 -60.5
vertex -108.5 27.5 -57.4
endloop
endfacet
facet normal -0.203 -0.189 -0.961
outer loop
vertex -101.4 23.2 -62.5
vertex -96.6 21.6 -63.2
vertex -96.8 20.8 -63
endloop
endfacet
facet normal -0.019 0.353 -0.935
outer loop
vertex -101.4 23.2 -62.5
vertex -96.5 22.4 -62.9
vertex -96.6 21.6 -63.2
endloop
endfacet
facet normal 0.071 0.76 -0.646
outer loop
vertex -101.4 23.2 -62.5
vertex -96.4 22.9 -62.3
vertex -96.5 22.4 -62.9
endloop
endfacet
facet normal 0.071 0.72 -0.69
outer loop
vertex -101.4 23.2 -62.5
vertex -104.3 25.4 -60.5
vertex -96.4 22.9 -62.3
endloop
endfacet
facet normal -0.266 0.432 -0.862
outer loop
vertex -101.4 23.2 -62.5
vertex -105.6 24.6 -60.5
vertex -104.3 25.4 -60.5
endloop
endfacet
facet normal -0.038 0.643 0.765
outer loop
vertex -91.1 73.9 36.6
vertex -86.3 72.4 38.1
vertex -86.2 73 37.6
endloop
endfacet
facet normal 0.128 0.962 0.241
outer loop
vertex -91.1 73.9 36.6
vertex -86.2 73 37.6
vertex -86.2 73.2 36.8
endloop
endfacet
facet normal 0.145 0.982 -0.123
outer loop
vertex -91.1 73.9 36.6
vertex -86.2 73.2 36.8
vertex -86.2 73.1 36
endloop
endfacet
facet normal -0.188 0.964 0.19
outer loop
vertex -96.8 73.5 33
vertex -95.7 73.3 35.1
vertex -91.1 73.9 36.6
endloop
endfacet
facet normal -0.439 0.843 0.31
outer loop
vertex -99.5 72.5 31.9
vertex -95.7 73.3 35.1
vertex -96.8 73.5 33
endloop
endfacet
facet normal -0.871 0.49 -0.014
outer loop
vertex -102.1 70.9 28
vertex -103.1 69 23.6
vertex -103.5 68.3 24
endloop
endfacet
facet normal -0.609 0.769 -0.194
outer loop
vertex -102.1 70.9 28
vertex -102.5 69.4 23.3
vertex -103.1 69 23.6
endloop
endfacet
facet normal -0.502 0.835 -0.224
outer loop
vertex -101 71.4 27.4
vertex -102.5 69.4 23.3
vertex -102.1 70.9 28
endloop
endfacet
facet normal -0.296 0.946 -0.132
outer loop
vertex -101 71.4 27.4
vertex -99.5 72.5 31.9
vertex -96.8 73.5 33
endloop
endfacet
facet normal -0.444 0.893 -0.07
outer loop
vertex -101 71.4 27.4
vertex -102.1 70.9 28
vertex -99.5 72.5 31.9
endloop
endfacet
facet normal -0.891 0.435 -0.13
outer loop
vertex -111 31.2 -48.8
vertex -103.5 68.3 24
vertex -103.1 69 23.6
endloop
endfacet
facet normal -0.628 0.718 -0.3
outer loop
vertex -110.7 31.9 -49.2
vertex -103.1 69 23.6
vertex -102.5 69.4 23.3
endloop
endfacet
facet normal -0.932 0.352 -0.082
outer loop
vertex -110.7 31.9 -49.2
vertex -111 31.2 -48.8
vertex -103.1 69 23.6
endloop
endfacet
facet normal -0.326 0.854 -0.405
outer loop
vertex -110.2 30.1 -53.4
vertex -110.7 31.9 -49.2
vertex -102.5 69.4 23.3
endloop
endfacet
facet normal 0.071 0.886 -0.458
outer loop
vertex -109.2 32.3 -49.5
vertex -102.5 69.4 23.3
vertex -101 71.4 27.4
endloop
endfacet
facet normal -0.286 0.864 -0.414
outer loop
vertex -109.2 32.3 -49.5
vertex -110.2 30.1 -53.4
vertex -102.5 69.4 23.3
endloop
endfacet
facet normal -0.539 -0.013 0.842
outer loop
vertex 78.1 -57.1 -18.5
vertex 82.3 -56.3 -15.8
vertex 75.4 -55.3 -20.2
endloop
endfacet
facet normal -0.207 -0.802 0.56
outer loop
vertex 84.2 -57 -16.1
vertex 82.3 -56.3 -15.8
vertex 78.1 -57.1 -18.5
endloop
endfacet
facet normal 0.091 -0.25 0.964
outer loop
vertex 89.8 -55.5 -16.3
vertex 90.2 -54.2 -16
vertex 82.3 -56.3 -15.8
endloop
endfacet
facet normal 0.085 -0.188 0.978
outer loop
vertex 89.8 -55.5 -16.3
vertex 82.3 -56.3 -15.8
vertex 84.2 -57 -16.1
endloop
endfacet
facet normal 0.663 0 0.748
outer loop
vertex 95.5 -51.4 -20.7
vertex 95.5 -50.1 -20.7
vertex 90.2 -54.2 -16
endloop
endfacet
facet normal 0.718 -0.359 0.596
outer loop
vertex 95.5 -51.4 -20.7
vertex 90.2 -54.2 -16
vertex 89.8 -55.5 -16.3
endloop
endfacet
facet normal 0.992 -0.111 0.053
outer loop
vertex 96.2 -47.1 -27.6
vertex 96.1 -47 -25.5
vertex 95.5 -50.1 -20.7
endloop
endfacet
facet normal 0.995 0 0.101
outer loop
vertex 96.2 -47.1 -27.6
vertex 95.5 -50.1 -20.7
vertex 95.5 -51.4 -20.7
endloop
endfacet
facet normal 0.758 0.652 0.005
outer loop
vertex 96.2 -47.1 -27.6
vertex 93.9 -44.4 -30.7
vertex 96.1 -47 -25.5
endloop
endfacet
facet normal 0.517 0.725 -0.455
outer loop
vertex 92.7 -44.8 -32.7
vertex 89.1 -43.3 -34.4
vertex 93.9 -44.4 -30.7
endloop
endfacet
facet normal 0.842 0.112 -0.528
outer loop
vertex 92.7 -44.8 -32.7
vertex 93.9 -44.4 -30.7
vertex 96.2 -47.1 -27.6
endloop
endfacet
facet normal 0.511 0.327 -0.795
outer loop
vertex 87.5 -44.2 -35.8
vertex 89.1 -43.3 -34.4
vertex 92.7 -44.8 -32.7
endloop
endfacet
facet normal 0.047 0.815 -0.578
outer loop
vertex 87.5 -44.2 -35.8
vertex 82.8 -44 -35.9
vertex 89.1 -43.3 -34.4
endloop
endfacet
facet normal 0.028 0.171 -0.985
outer loop
vertex 81.4 -45.5 -36.2
vertex 82.8 -44 -35.9
vertex 87.5 -44.2 -35.8
endloop
endfacet
facet normal -0.285 0.068 -0.956
outer loop
vertex 76.5 -47.9 -34.3
vertex 77.6 -46.1 -34.5
vertex 82.8 -44 -35.9
endloop
endfacet
facet normal -0.528 0.611 -0.59
outer loop
vertex 76.5 -47.9 -34.3
vertex 82.8 -44 -35.9
vertex 81.4 -45.5 -36.2
endloop
endfacet
facet normal -0.789 0.434 -0.435
outer loop
vertex 76.5 -47.9 -34.3
vertex 73.8 -49.3 -30.8
vertex 77.6 -46.1 -34.5
endloop
endfacet
facet normal -0.721 -0.238 -0.651
outer loop
vertex 73.5 -51.4 -29.7
vertex 73.8 -49.3 -30.8
vertex 76.5 -47.9 -34.3
endloop
endfacet
facet normal -0.992 0.108 -0.065
outer loop
vertex 73.5 -51.4 -29.7
vertex 73.1 -52.6 -25.6
vertex 73.8 -49.3 -30.8
endloop
endfacet
facet normal -0.919 -0.344 -0.19
outer loop
vertex 73.6 -54.6 -24.4
vertex 73.1 -52.6 -25.6
vertex 73.5 -51.4 -29.7
endloop
endfacet
facet normal -0.919 0.007 0.395
outer loop
vertex 73.6 -54.6 -24.4
vertex 75.4 -55.3 -20.2
vertex 73.1 -52.6 -25.6
endloop
endfacet
facet normal -0.605 -0.786 0.128
outer loop
vertex 78.1 -57.1 -18.5
vertex 75.4 -55.3 -20.2
vertex 73.6 -54.6 -24.4
endloop
endfacet
facet normal 0.209 -0.816 -0.538
outer loop
vertex 85 -45.5 -34.8
vertex 81.4 -45.5 -36.2
vertex 87.5 -44.2 -35.8
endloop
endfacet
facet normal 0.217 -0.839 -0.5
outer loop
vertex 78.5 -47.8 -33.6
vertex 76.5 -47.9 -34.3
vertex 81.4 -45.5 -36.2
endloop
endfacet
facet normal 0.2 -0.834 -0.514
outer loop
vertex 78.5 -47.8 -33.6
vertex 81.4 -45.5 -36.2
vertex 85 -45.5 -34.8
endloop
endfacet
facet normal 0.22 -0.82 -0.528
outer loop
vertex 91.4 -45.6 -32
vertex 87.5 -44.2 -35.8
vertex 92.7 -44.8 -32.7
endloop
endfacet
facet normal 0.217 -0.822 -0.526
outer loop
vertex 91.4 -45.6 -32
vertex 85 -45.5 -34.8
vertex 87.5 -44.2 -35.8
endloop
endfacet
facet normal 0.224 -0.822 -0.524
outer loop
vertex 96.2 -47.1 -27.6
vertex 91.4 -45.6 -32
vertex 92.7 -44.8 -32.7
endloop
endfacet
facet normal 0.22 -0.833 -0.509
outer loop
vertex 75.4 -51 -29.7
vertex 76.5 -47.9 -34.3
vertex 78.5 -47.8 -33.6
endloop
endfacet
facet normal 0.176 -0.835 -0.521
outer loop
vertex 73.5 -51.4 -29.7
vertex 76.5 -47.9 -34.3
vertex 75.4 -51 -29.7
endloop
endfacet
facet normal 0.209 -0.833 -0.512
outer loop
vertex 94.3 -47.7 -27.4
vertex 91.4 -45.6 -32
vertex 96.2 -47.1 -27.6
endloop
endfacet
facet normal 0.177 -0.841 -0.511
outer loop
vertex 75.2 -53.9 -25
vertex 73.5 -51.4 -29.7
vertex 75.4 -51 -29.7
endloop
endfacet
facet normal 0.176 -0.841 -0.511
outer loop
vertex 73.6 -54.6 -24.4
vertex 73.5 -51.4 -29.7
vertex 75.2 -53.9 -25
endloop
endfacet
facet normal 0.215 -0.844 -0.492
outer loop
vertex 94.3 -50.5 -22.6
vertex 94.3 -47.7 -27.4
vertex 96.2 -47.1 -27.6
endloop
endfacet
facet normal 0.172 -0.844 -0.508
outer loop
vertex 95.5 -51.4 -20.7
vertex 94.3 -50.5 -22.6
vertex 96.2 -47.1 -27.6
endloop
endfacet
facet normal 0.188 -0.851 -0.491
outer loop
vertex 78.1 -55.8 -20.6
vertex 73.6 -54.6 -24.4
vertex 75.2 -53.9 -25
endloop
endfacet
facet normal 0.202 -0.829 -0.521
outer loop
vertex 90.2 -54.2 -18.3
vertex 94.3 -50.5 -22.6
vertex 95.5 -51.4 -20.7
endloop
endfacet
facet normal 0.213 -0.831 -0.514
outer loop
vertex 78.1 -57.1 -18.5
vertex 73.6 -54.6 -24.4
vertex 78.1 -55.8 -20.6
endloop
endfacet
facet normal 0.216 -0.838 -0.502
outer loop
vertex 89.8 -55.5 -16.3
vertex 90.2 -54.2 -18.3
vertex 95.5 -51.4 -20.7
endloop
endfacet
facet normal 0.211 -0.831 -0.514
outer loop
vertex 78.1 -57.1 -18.5
vertex 78.1 -55.8 -20.6
vertex 83.2 -56.3 -17.7
endloop
endfacet
facet normal 0.208 -0.839 -0.503
outer loop
vertex 89.8 -55.5 -16.3
vertex 83.2 -56.3 -17.7
vertex 90.2 -54.2 -18.3
endloop
endfacet
facet normal 0.208 -0.842 -0.498
outer loop
vertex 84.2 -57 -16.1
vertex 83.2 -56.3 -17.7
vertex 89.8 -55.5 -16.3
endloop
endfacet
facet normal 0.21 -0.841 -0.499
outer loop
vertex 84.2 -57 -16.1
vertex 78.1 -57.1 -18.5
vertex 83.2 -56.3 -17.7
endloop
endfacet
facet normal -0.214 0.831 0.512
outer loop
vertex 88 -44.2 -33.4
vertex 89.1 -43.3 -34.4
vertex 82.8 -44 -35.9
endloop
endfacet
facet normal -0.209 0.839 0.502
outer loop
vertex 88 -44.2 -33.4
vertex 82.8 -44 -35.9
vertex 81.1 -45.5 -34.1
endloop
endfacet
facet normal -0.202 0.838 0.508
outer loop
vertex 81.1 -45.5 -34.1
vertex 82.8 -44 -35.9
vertex 77.6 -46.1 -34.5
endloop
endfacet
facet normal -0.209 0.83 0.517
outer loop
vertex 88 -44.2 -33.4
vertex 93.9 -44.4 -30.7
vertex 89.1 -43.3 -34.4
endloop
endfacet
facet normal -0.21 0.836 0.507
outer loop
vertex 76.8 -48 -31.7
vertex 77.6 -46.1 -34.5
vertex 73.8 -49.3 -30.8
endloop
endfacet
facet normal -0.202 0.836 0.51
outer loop
vertex 76.8 -48 -31.7
vertex 81.1 -45.5 -34.1
vertex 77.6 -46.1 -34.5
endloop
endfacet
facet normal -0.206 0.833 0.513
outer loop
vertex 92.5 -45.3 -29.8
vertex 93.9 -44.4 -30.7
vertex 88 -44.2 -33.4
endloop
endfacet
facet normal -0.212 0.837 0.504
outer loop
vertex 74.7 -51 -27.6
vertex 76.8 -48 -31.7
vertex 73.8 -49.3 -30.8
endloop
endfacet
facet normal -0.218 0.838 0.5
outer loop
vertex 94.5 -47.7 -24.9
vertex 93.9 -44.4 -30.7
vertex 92.5 -45.3 -29.8
endloop
endfacet
facet normal -0.183 0.846 0.5
outer loop
vertex 96.1 -47 -25.5
vertex 93.9 -44.4 -30.7
vertex 94.5 -47.7 -24.9
endloop
endfacet
facet normal -0.208 0.838 0.504
outer loop
vertex 73.1 -52.6 -25.6
vertex 74.7 -51 -27.6
vertex 73.8 -49.3 -30.8
endloop
endfacet
facet normal -0.172 0.837 0.519
outer loop
vertex 95.5 -50.1 -20.7
vertex 96.1 -47 -25.5
vertex 94.5 -47.7 -24.9
endloop
endfacet
facet normal -0.197 0.836 0.512
outer loop
vertex 75.7 -53.7 -22.8
vertex 74.7 -51 -27.6
vertex 73.1 -52.6 -25.6
endloop
endfacet
facet normal -0.192 0.832 0.521
outer loop
vertex 92.2 -51.8 -19.2
vertex 95.5 -50.1 -20.7
vertex 94.5 -47.7 -24.9
endloop
endfacet
facet normal -0.181 0.847 0.5
outer loop
vertex 75.4 -55.3 -20.2
vertex 75.7 -53.7 -22.8
vertex 73.1 -52.6 -25.6
endloop
endfacet
facet normal -0.193 0.845 0.498
outer loop
vertex 79.2 -55.2 -18.9
vertex 75.7 -53.7 -22.8
vertex 75.4 -55.3 -20.2
endloop
endfacet
facet normal -0.21 0.841 0.499
outer loop
vertex 90.2 -54.2 -16
vertex 92.2 -51.8 -19.2
vertex 85.9 -54.8 -16.8
endloop
endfacet
facet normal -0.204 0.84 0.502
outer loop
vertex 90.2 -54.2 -16
vertex 95.5 -50.1 -20.7
vertex 92.2 -51.8 -19.2
endloop
endfacet
facet normal -0.191 0.849 0.492
outer loop
vertex 82.3 -56.3 -15.8
vertex 79.2 -55.2 -18.9
vertex 75.4 -55.3 -20.2
endloop
endfacet
facet normal -0.21 0.839 0.501
outer loop
vertex 82.3 -56.3 -15.8
vertex 90.2 -54.2 -16
vertex 85.9 -54.8 -16.8
endloop
endfacet
facet normal -0.208 0.837 0.506
outer loop
vertex 82.3 -56.3 -15.8
vertex 85.9 -54.8 -16.8
vertex 79.2 -55.2 -18.9
endloop
endfacet
facet normal 0.297 0.038 -0.954
outer loop
vertex 83.2 -56.3 -17.7
vertex 79.2 -55.2 -18.9
vertex 85.9 -54.8 -16.8
endloop
endfacet
facet normal 0.367 0.777 -0.512
outer loop
vertex 83.2 -56.3 -17.7
vertex 78.1 -55.8 -20.6
vertex 79.2 -55.2 -18.9
endloop
endfacet
facet normal -0.317 -0.09 -0.944
outer loop
vertex 90.2 -54.2 -18.3
vertex 85.9 -54.8 -16.8
vertex 92.2 -51.8 -19.2
endloop
endfacet
facet normal -0.288 0.818 -0.499
outer loop
vertex 90.2 -54.2 -18.3
vertex 83.2 -56.3 -17.7
vertex 85.9 -54.8 -16.8
endloop
endfacet
facet normal -0.683 -0.434 -0.588
outer loop
vertex 94.3 -50.5 -22.6
vertex 92.2 -51.8 -19.2
vertex 94.5 -47.7 -24.9
endloop
endfacet
facet normal -0.787 0.553 -0.275
outer loop
vertex 94.3 -50.5 -22.6
vertex 90.2 -54.2 -18.3
vertex 92.2 -51.8 -19.2
endloop
endfacet
facet normal -0.829 -0.555 0.066
outer loop
vertex 94.3 -47.7 -27.4
vertex 94.5 -47.7 -24.9
vertex 92.5 -45.3 -29.8
endloop
endfacet
facet normal -0.988 0.135 0.079
outer loop
vertex 94.3 -47.7 -27.4
vertex 94.3 -50.5 -22.6
vertex 94.5 -47.7 -24.9
endloop
endfacet
facet normal -0.867 -0.191 0.46
outer loop
vertex 91.4 -45.6 -32
vertex 94.3 -47.7 -27.4
vertex 92.5 -45.3 -29.8
endloop
endfacet
facet normal -0.476 -0.808 0.348
outer loop
vertex 91.4 -45.6 -32
vertex 92.5 -45.3 -29.8
vertex 88 -44.2 -33.4
endloop
endfacet
facet normal -0.401 -0.059 0.914
outer loop
vertex 85 -45.5 -34.8
vertex 91.4 -45.6 -32
vertex 88 -44.2 -33.4
endloop
endfacet
facet normal 0.099 -0.826 0.554
outer loop
vertex 85 -45.5 -34.8
vertex 88 -44.2 -33.4
vertex 81.1 -45.5 -34.1
endloop
endfacet
facet normal 0.626 -0.6 0.497
outer loop
vertex 78.5 -47.8 -33.6
vertex 81.1 -45.5 -34.1
vertex 76.8 -48 -31.7
endloop
endfacet
facet normal 0.177 0.014 0.984
outer loop
vertex 78.5 -47.8 -33.6
vertex 85 -45.5 -34.8
vertex 81.1 -45.5 -34.1
endloop
endfacet
facet normal 0.924 -0.226 0.308
outer loop
vertex 75.4 -51 -29.7
vertex 76.8 -48 -31.7
vertex 74.7 -51 -27.6
endloop
endfacet
facet normal 0.736 0.103 0.669
outer loop
vertex 75.4 -51 -29.7
vertex 78.5 -47.8 -33.6
vertex 76.8 -48 -31.7
endloop
endfacet
facet normal 0.975 -0.028 -0.219
outer loop
vertex 75.2 -53.9 -25
vertex 74.7 -51 -27.6
vertex 75.7 -53.7 -22.8
endloop
endfacet
facet normal 0.866 0.408 0.289
outer loop
vertex 75.2 -53.9 -25
vertex 75.4 -51 -29.7
vertex 74.7 -51 -27.6
endloop
endfacet
facet normal 0.751 0.62 -0.227
outer loop
vertex 78.1 -55.8 -20.6
vertex 75.2 -53.9 -25
vertex 75.7 -53.7 -22.8
endloop
endfacet
facet normal 0.766 0.26 -0.588
outer loop
vertex 78.1 -55.8 -20.6
vertex 75.7 -53.7 -22.8
vertex 79.2 -55.2 -18.9
endloop
endfacet
facet normal -0.47 -0.495 0.731
outer loop
vertex 81.5 -58.6 -23.1
vertex 83.3 -54.1 -18.9
vertex 79.3 -53.7 -21.2
endloop
endfacet
facet normal -0.207 -0.622 0.755
outer loop
vertex 86.8 -58.3 -21.4
vertex 83.3 -54.1 -18.9
vertex 81.5 -58.6 -23.1
endloop
endfacet
facet normal 0.176 -0.391 0.903
outer loop
vertex 86.8 -58.3 -21.4
vertex 88.9 -52.5 -19.3
vertex 83.3 -54.1 -18.9
endloop
endfacet
facet normal 0.49 -0.448 0.748
outer loop
vertex 91.8 -56 -23.3
vertex 88.9 -52.5 -19.3
vertex 86.8 -58.3 -21.4
endloop
endfacet
facet normal 0.774 -0.077 0.628
outer loop
vertex 91.8 -56 -23.3
vertex 92.2 -49.5 -23
vertex 88.9 -52.5 -19.3
endloop
endfacet
facet normal 0.943 -0.073 0.325
outer loop
vertex 93.6 -52.8 -27.8
vertex 92.2 -49.5 -23
vertex 91.8 -56 -23.3
endloop
endfacet
facet normal 0.924 0.382 0.007
outer loop
vertex 93.6 -52.8 -27.8
vertex 90.8 -46 -29.3
vertex 92.2 -49.5 -23
endloop
endfacet
facet normal 0.92 0.333 -0.207
outer loop
vertex 92 -50.8 -31.7
vertex 90.8 -46 -29.3
vertex 93.6 -52.8 -27.8
endloop
endfacet
facet normal 0.614 0.47 -0.634
outer loop
vertex 88.6 -50 -34.4
vertex 90.8 -46 -29.3
vertex 92 -50.8 -31.7
endloop
endfacet
facet normal 0.381 0.641 -0.667
outer loop
vertex 88.6 -50 -34.4
vertex 84.7 -45.6 -32.4
vertex 90.8 -46 -29.3
endloop
endfacet
facet normal -0.345 0.513 -0.786
outer loop
vertex 83.2 -50.9 -35.2
vertex 79.6 -47.5 -31.4
vertex 84.7 -45.6 -32.4
endloop
endfacet
facet normal 0.056 0.454 -0.889
outer loop
vertex 83.2 -50.9 -35.2
vertex 84.7 -45.6 -32.4
vertex 88.6 -50 -34.4
endloop
endfacet
facet normal -0.823 0.176 -0.539
outer loop
vertex 79.6 -53 -33.2
vertex 77.1 -50 -28.4
vertex 79.6 -47.5 -31.4
endloop
endfacet
facet normal -0.579 0.254 -0.775
outer loop
vertex 79.6 -53 -33.2
vertex 79.6 -47.5 -31.4
vertex 83.2 -50.9 -35.2
endloop
endfacet
facet normal -0.885 0.007 -0.465
outer loop
vertex 77.9 -55.4 -30
vertex 77.1 -50 -28.4
vertex 79.6 -53 -33.2
endloop
endfacet
facet normal -0.988 -0.118 -0.095
outer loop
vertex 77.9 -55.4 -30
vertex 77 -52.2 -24.6
vertex 77.1 -50 -28.4
endloop
endfacet
facet normal -0.947 -0.319 0.031
outer loop
vertex 78.7 -57.4 -26.2
vertex 77 -52.2 -24.6
vertex 77.9 -55.4 -30
endloop
endfacet
facet normal -0.833 -0.392 0.39
outer loop
vertex 78.7 -57.4 -26.2
vertex 79.3 -53.7 -21.2
vertex 77 -52.2 -24.6
endloop
endfacet
facet normal -0.728 -0.506 0.462
outer loop
vertex 81.5 -58.6 -23.1
vertex 79.3 -53.7 -21.2
vertex 78.7 -57.4 -26.2
endloop
endfacet
facet normal 0.215 -0.82 -0.531
outer loop
vertex 87.1 -51.3 -33
vertex 83.2 -50.9 -35.2
vertex 88.6 -50 -34.4
endloop
endfacet
facet normal 0.217 -0.842 -0.494
outer loop
vertex 82.2 -52.8 -32.4
vertex 79.6 -53 -33.2
vertex 83.2 -50.9 -35.2
endloop
endfacet
facet normal 0.197 -0.843 -0.502
outer loop
vertex 82.2 -52.8 -32.4
vertex 83.2 -50.9 -35.2
vertex 87.1 -51.3 -33
endloop
endfacet
facet normal 0.218 -0.826 -0.519
outer loop
vertex 90.6 -52.3 -29.9
vertex 88.6 -50 -34.4
vertex 92 -50.8 -31.7
endloop
endfacet
facet normal 0.227 -0.823 -0.521
outer loop
vertex 90.6 -52.3 -29.9
vertex 87.1 -51.3 -33
vertex 88.6 -50 -34.4
endloop
endfacet
facet normal 0.22 -0.833 -0.508
outer loop
vertex 77.9 -55.4 -30
vertex 79.6 -53 -33.2
vertex 82.2 -52.8 -32.4
endloop
endfacet
facet normal 0.212 -0.829 -0.518
outer loop
vertex 80.3 -55.1 -29.5
vertex 77.9 -55.4 -30
vertex 82.2 -52.8 -32.4
endloop
endfacet
facet normal 0.223 -0.827 -0.516
outer loop
vertex 90.6 -52.3 -29.9
vertex 92 -50.8 -31.7
vertex 93.6 -52.8 -27.8
endloop
endfacet
facet normal 0.212 -0.838 -0.503
outer loop
vertex 91 -54.3 -26.4
vertex 90.6 -52.3 -29.9
vertex 93.6 -52.8 -27.8
endloop
endfacet
facet normal 0.181 -0.846 -0.502
outer loop
vertex 78.7 -57.4 -26.2
vertex 80.3 -55.1 -29.5
vertex 81.4 -57 -25.9
endloop
endfacet
facet normal 0.208 -0.847 -0.489
outer loop
vertex 78.7 -57.4 -26.2
vertex 77.9 -55.4 -30
vertex 80.3 -55.1 -29.5
endloop
endfacet
facet normal 0.206 -0.835 -0.511
outer loop
vertex 91.8 -56 -23.3
vertex 91 -54.3 -26.4
vertex 93.6 -52.8 -27.8
endloop
endfacet
facet normal 0.184 -0.841 -0.509
outer loop
vertex 88.5 -56.3 -24
vertex 91 -54.3 -26.4
vertex 91.8 -56 -23.3
endloop
endfacet
facet normal 0.181 -0.851 -0.493
outer loop
vertex 81.5 -58.6 -23.1
vertex 78.7 -57.4 -26.2
vertex 81.4 -57 -25.9
endloop
endfacet
facet normal 0.204 -0.847 -0.491
outer loop
vertex 81.5 -58.6 -23.1
vertex 81.4 -57 -25.9
vertex 84.8 -57.4 -23.8
endloop
endfacet
facet normal 0.186 -0.834 -0.52
outer loop
vertex 86.8 -58.3 -21.4
vertex 88.5 -56.3 -24
vertex 91.8 -56 -23.3
endloop
endfacet
facet normal 0.222 -0.838 -0.499
outer loop
vertex 86.8 -58.3 -21.4
vertex 84.8 -57.4 -23.8
vertex 88.5 -56.3 -24
endloop
endfacet
facet normal 0.205 -0.848 -0.489
outer loop
vertex 86.8 -58.3 -21.4
vertex 81.5 -58.6 -23.1
vertex 84.8 -57.4 -23.8
endloop
endfacet
facet normal -0.264 0.838 0.478
outer loop
vertex 77 -52.2 -24.6
vertex 79.6 -47.5 -31.4
vertex 77.1 -50 -28.4
endloop
endfacet
facet normal -0.203 0.837 0.508
outer loop
vertex 79.3 -53.7 -21.2
vertex 90.8 -46 -29.3
vertex 84.7 -45.6 -32.4
endloop
endfacet
facet normal -0.213 0.838 0.503
outer loop
vertex 79.3 -53.7 -21.2
vertex 84.7 -45.6 -32.4
vertex 79.6 -47.5 -31.4
endloop
endfacet
facet normal -0.198 0.84 0.505
outer loop
vertex 79.3 -53.7 -21.2
vertex 79.6 -47.5 -31.4
vertex 77 -52.2 -24.6
endloop
endfacet
facet normal -0.198 0.837 0.509
outer loop
vertex 83.3 -54.1 -18.9
vertex 92.2 -49.5 -23
vertex 90.8 -46 -29.3
endloop
endfacet
facet normal -0.206 0.839 0.504
outer loop
vertex 83.3 -54.1 -18.9
vertex 90.8 -46 -29.3
vertex 79.3 -53.7 -21.2
endloop
endfacet
facet normal -0.205 0.842 0.5
outer loop
vertex 83.3 -54.1 -18.9
vertex 88.9 -52.5 -19.3
vertex 92.2 -49.5 -23
endloop
endfacet
facet normal 0.477 0.667 -0.572
outer loop
vertex 81.4 -57 -25.9
vertex 81.9 -56.5 -24.9
vertex 83.5 -56.7 -23.8
endloop
endfacet
facet normal 0.206 0.383 -0.901
outer loop
vertex 84.8 -57.4 -23.8
vertex 83.5 -56.7 -23.8
vertex 85.5 -56.6 -23.3
endloop
endfacet
facet normal 0.407 0.755 -0.514
outer loop
vertex 84.8 -57.4 -23.8
vertex 81.4 -57 -25.9
vertex 83.5 -56.7 -23.8
endloop
endfacet
facet normal -0.246 0.659 -0.711
outer loop
vertex 84.8 -57.4 -23.8
vertex 85.5 -56.6 -23.3
vertex 87.4 -56 -23.4
endloop
endfacet
facet normal -0.439 0.159 -0.884
outer loop
vertex 88.5 -56.3 -24
vertex 87.4 -56 -23.4
vertex 89.1 -55.2 -24.1
endloop
endfacet
facet normal -0.229 0.636 -0.737
outer loop
vertex 88.5 -56.3 -24
vertex 84.8 -57.4 -23.8
vertex 87.4 -56 -23.4
endloop
endfacet
facet normal -0.789 0.31 -0.53
outer loop
vertex 91 -54.3 -26.4
vertex 89.1 -55.2 -24.1
vertex 90.3 -54.2 -25.3
endloop
endfacet
facet normal -0.826 -0.257 -0.502
outer loop
vertex 91 -54.3 -26.4
vertex 90.3 -54.2 -25.3
vertex 90.9 -53 -26.9
endloop
endfacet
facet normal -0.781 0.381 -0.496
outer loop
vertex 91 -54.3 -26.4
vertex 88.5 -56.3 -24
vertex 89.1 -55.2 -24.1
endloop
endfacet
facet normal -0.995 -0.041 0.093
outer loop
vertex 91 -54.3 -26.4
vertex 90.9 -53 -26.9
vertex 90.7 -52 -28.6
endloop
endfacet
facet normal -0.838 -0.514 0.183
outer loop
vertex 90.6 -52.3 -29.9
vertex 90.7 -52 -28.6
vertex 89.9 -51.3 -30.3
endloop
endfacet
facet normal -0.995 -0.046 0.087
outer loop
vertex 90.6 -52.3 -29.9
vertex 91 -54.3 -26.4
vertex 90.7 -52 -28.6
endloop
endfacet
facet normal -0.679 -0.206 0.704
outer loop
vertex 87.1 -51.3 -33
vertex 89.9 -51.3 -30.3
vertex 88.4 -50.8 -31.6
endloop
endfacet
facet normal -0.328 -0.751 0.573
outer loop
vertex 87.1 -51.3 -33
vertex 88.4 -50.8 -31.6
vertex 86.6 -50.7 -32.5
endloop
endfacet
facet normal -0.681 -0.194 0.706
outer loop
vertex 87.1 -51.3 -33
vertex 90.6 -52.3 -29.9
vertex 89.9 -51.3 -30.3
endloop
endfacet
facet normal 0.045 -0.617 0.786
outer loop
vertex 87.1 -51.3 -33
vertex 86.6 -50.7 -32.5
vertex 84.6 -51.1 -32.7
endloop
endfacet
facet normal 0.31 -0.277 0.91
outer loop
vertex 82.2 -52.8 -32.4
vertex 84.6 -51.1 -32.7
vertex 82.8 -51.8 -32.3
endloop
endfacet
facet normal 0.12 0.006 0.993
outer loop
vertex 82.2 -52.8 -32.4
vertex 87.1 -51.3 -33
vertex 84.6 -51.1 -32.7
endloop
endfacet
facet normal 0.667 -0.459 0.587
outer loop
vertex 82.2 -52.8 -32.4
vertex 82.8 -51.8 -32.3
vertex 81.3 -52.7 -31.3
endloop
endfacet
facet normal 0.787 0.125 0.604
outer loop
vertex 80.3 -55.1 -29.5
vertex 81.3 -52.7 -31.3
vertex 80.4 -53.8 -29.9
endloop
endfacet
facet normal 0.772 0.142 0.619
outer loop
vertex 80.3 -55.1 -29.5
vertex 82.2 -52.8 -32.4
vertex 81.3 -52.7 -31.3
endloop
endfacet
facet normal 0.995 -0.051 0.084
outer loop
vertex 80.3 -55.1 -29.5
vertex 80.4 -53.8 -29.9
vertex 80.2 -54.9 -28.2
endloop
endfacet
facet normal 0.879 0.477 -0.006
outer loop
vertex 80.3 -55.1 -29.5
vertex 80.2 -54.9 -28.2
vertex 80.7 -55.8 -26.5
endloop
endfacet
facet normal 0.863 0.505 0.003
outer loop
vertex 81.4 -57 -25.9
vertex 80.3 -55.1 -29.5
vertex 80.7 -55.8 -26.5
endloop
endfacet
facet normal 0.824 0.22 -0.522
outer loop
vertex 81.4 -57 -25.9
vertex 80.7 -55.8 -26.5
vertex 81.9 -56.5 -24.9
endloop
endfacet
facet normal 0.208 -0.692 -0.692
outer loop
vertex 86.6 -50.8 -32.4
vertex 84.6 -51.1 -32.7
vertex 86.6 -50.7 -32.5
endloop
endfacet
facet normal 0.3 -0.675 -0.675
outer loop
vertex 88.4 -50.8 -31.6
vertex 86.6 -50.8 -32.4
vertex 86.6 -50.7 -32.5
endloop
endfacet
facet normal -0.936 0 -0.351
outer loop
vertex 90.3 -54.2 -25.3
vertex 90.3 -54.1 -25.3
vertex 90.9 -53 -26.9
endloop
endfacet
facet normal 0.469 -0.625 -0.625
outer loop
vertex 81.9 -56.5 -24.9
vertex 80.7 -55.8 -26.5
vertex 81.9 -56.4 -25
endloop
endfacet
facet normal -0.707 0 -0.707
outer loop
vertex 89.1 -55.2 -24.1
vertex 90.3 -54.1 -25.3
vertex 90.3 -54.2 -25.3
endloop
endfacet
facet normal 0.316 -0.671 -0.671
outer loop
vertex 83.6 -56.7 -23.9
vertex 81.9 -56.5 -24.9
vertex 81.9 -56.4 -25
endloop
endfacet
facet normal -0.074 -0.995 -0.074
outer loop
vertex 83.5 -56.7 -23.8
vertex 81.9 -56.5 -24.9
vertex 83.6 -56.7 -23.9
endloop
endfacet
facet normal 0.04 -0.998 0.04
outer loop
vertex 85.5 -56.6 -23.3
vertex 83.5 -56.7 -23.8
vertex 83.6 -56.7 -23.9
endloop
endfacet
facet normal -0.533 -0.721 0.443
outer loop
vertex 83.7 -57.3 -24.3
vertex 81.9 -56.4 -25
vertex 82.4 -57.2 -25.7
endloop
endfacet
facet normal -0.524 -0.531 0.666
outer loop
vertex 83.7 -57.3 -24.3
vertex 83.6 -56.7 -23.9
vertex 81.9 -56.4 -25
endloop
endfacet
facet normal -0.221 -0.566 0.794
outer loop
vertex 85.5 -56.6 -23.3
vertex 83.6 -56.7 -23.9
vertex 83.7 -57.3 -24.3
endloop
endfacet
facet normal 0.184 -0.437 0.88
outer loop
vertex 86.7 -56.9 -23.7
vertex 87.4 -56 -23.4
vertex 85.5 -56.6 -23.3
endloop
endfacet
facet normal 0.53 -0.651 0.544
outer loop
vertex 89.9 -55.3 -25
vertex 89.1 -55.2 -24.1
vertex 87.4 -56 -23.4
endloop
endfacet
facet normal 0.541 -0.613 0.577
outer loop
vertex 89.9 -55.3 -25
vertex 87.4 -56 -23.4
vertex 86.7 -56.9 -23.7
endloop
endfacet
facet normal 0.741 -0.08 0.667
outer loop
vertex 89.9 -55.3 -25
vertex 90.3 -54.1 -25.3
vertex 89.1 -55.2 -24.1
endloop
endfacet
facet normal 0.947 -0.274 0.167
outer loop
vertex 90.9 -53 -26.9
vertex 90.3 -54.1 -25.3
vertex 89.9 -55.3 -25
endloop
endfacet
facet normal 0.995 0.048 -0.089
outer loop
vertex 90.7 -53.1 -29.2
vertex 90.7 -52 -28.6
vertex 90.9 -53 -26.9
endloop
endfacet
facet normal 0.917 0.179 -0.358
outer loop
vertex 89.9 -51.9 -30.6
vertex 89.9 -51.3 -30.3
vertex 90.7 -52 -28.6
endloop
endfacet
facet normal 0.914 0.194 -0.356
outer loop
vertex 89.9 -51.9 -30.6
vertex 90.7 -52 -28.6
vertex 90.7 -53.1 -29.2
endloop
endfacet
facet normal 0.68 0.25 -0.689
outer loop
vertex 88.4 -51.9 -32
vertex 88.4 -50.8 -31.6
vertex 89.9 -51.3 -30.3
endloop
endfacet
facet normal 0.641 0.343 -0.687
outer loop
vertex 88.4 -51.9 -32
vertex 89.9 -51.3 -30.3
vertex 89.9 -51.9 -30.6
endloop
endfacet
facet normal 0.384 0.326 -0.864
outer loop
vertex 86.1 -51.8 -33
vertex 86.6 -50.8 -32.4
vertex 88.4 -50.8 -31.6
endloop
endfacet
facet normal 0.39 0.315 -0.865
outer loop
vertex 86.1 -51.8 -33
vertex 88.4 -50.8 -31.6
vertex 88.4 -51.9 -32
endloop
endfacet
facet normal 0.056 0.493 -0.868
outer loop
vertex 84.6 -51.1 -32.7
vertex 86.6 -50.8 -32.4
vertex 86.1 -51.8 -33
endloop
endfacet
facet normal -0.231 0.037 -0.972
outer loop
vertex 82.2 -52.9 -32.2
vertex 82.8 -51.8 -32.3
vertex 84.6 -51.1 -32.7
endloop
endfacet
facet normal -0.645 0.287 -0.708
outer loop
vertex 82.2 -52.9 -32.2
vertex 81.3 -52.7 -31.3
vertex 82.8 -51.8 -32.3
endloop
endfacet
facet normal -0.737 -0.214 -0.642
outer loop
vertex 80.4 -55 -29.5
vertex 80.4 -53.8 -29.9
vertex 81.3 -52.7 -31.3
endloop
endfacet
facet normal -0.713 -0.238 -0.66
outer loop
vertex 80.4 -55 -29.5
vertex 81.3 -52.7 -31.3
vertex 82.2 -52.9 -32.2
endloop
endfacet
facet normal -0.988 -0.049 -0.148
outer loop
vertex 80.4 -55 -29.5
vertex 80.2 -54.9 -28.2
vertex 80.4 -53.8 -29.9
endloop
endfacet
facet normal -0.845 -0.528 -0.089
outer loop
vertex 81 -56.4 -26.9
vertex 80.2 -54.9 -28.2
vertex 80.4 -55 -29.5
endloop
endfacet
facet normal -0.889 -0.457 0.019
outer loop
vertex 81 -56.4 -26.9
vertex 80.7 -55.8 -26.5
vertex 80.2 -54.9 -28.2
endloop
endfacet
facet normal -0.727 -0.593 0.345
outer loop
vertex 81 -56.4 -26.9
vertex 81.9 -56.4 -25
vertex 80.7 -55.8 -26.5
endloop
endfacet
facet normal -0.659 -0.685 0.312
outer loop
vertex 82.4 -57.2 -25.7
vertex 81.9 -56.4 -25
vertex 81 -56.4 -26.9
endloop
endfacet
facet normal -0.008 -0.812 0.584
outer loop
vertex 86.7 -56.9 -23.7
vertex 85.5 -56.6 -23.3
vertex 83.7 -57.3 -24.3
endloop
endfacet
facet normal 0.12 -0.976 -0.182
outer loop
vertex 87.3 -56.8 -24.6
vertex 83.7 -57.3 -24.3
vertex 82.4 -57.2 -25.7
endloop
endfacet
facet normal 0.136 -0.991 -0.019
outer loop
vertex 87.3 -56.8 -24.6
vertex 86.7 -56.9 -23.7
vertex 83.7 -57.3 -24.3
endloop
endfacet
facet normal 0.512 -0.821 0.25
outer loop
vertex 89.9 -55.3 -25
vertex 86.7 -56.9 -23.7
vertex 87.3 -56.8 -24.6
endloop
endfacet
facet normal 0.461 -0.859 -0.223
outer loop
vertex 90.6 -54.3 -27.4
vertex 89.9 -55.3 -25
vertex 87.3 -56.8 -24.6
endloop
endfacet
facet normal 0.947 -0.28 0.16
outer loop
vertex 90.6 -54.3 -27.4
vertex 90.9 -53 -26.9
vertex 89.9 -55.3 -25
endloop
endfacet
facet normal 0.978 -0.196 -0.076
outer loop
vertex 90.7 -53.1 -29.2
vertex 90.9 -53 -26.9
vertex 90.6 -54.3 -27.4
endloop
endfacet
facet normal 0.634 -0.37 -0.679
outer loop
vertex 88.4 -51.9 -32
vertex 89.9 -51.9 -30.6
vertex 90.7 -53.1 -29.2
endloop
endfacet
facet normal -0.199 -0.007 -0.98
outer loop
vertex 82.2 -52.9 -32.2
vertex 84.6 -51.1 -32.7
vertex 86.1 -51.8 -33
endloop
endfacet
facet normal 0.035 -0.667 -0.744
outer loop
vertex 81.5 -54.5 -30.8
vertex 82.2 -52.9 -32.2
vertex 86.1 -51.8 -33
endloop
endfacet
facet normal -0.666 -0.304 -0.681
outer loop
vertex 81.5 -54.5 -30.8
vertex 80.4 -55 -29.5
vertex 82.2 -52.9 -32.2
endloop
endfacet
facet normal -0.126 -0.885 -0.448
outer loop
vertex 81 -56.4 -26.9
vertex 80.4 -55 -29.5
vertex 81.5 -54.5 -30.8
endloop
endfacet
facet normal -0.123 -0.886 -0.447
outer loop
vertex 82.4 -57.2 -25.7
vertex 81 -56.4 -26.9
vertex 81.5 -54.5 -30.8
endloop
endfacet
facet normal 0.222 -0.817 -0.532
outer loop
vertex 90.6 -54.3 -27.4
vertex 88.4 -51.9 -32
vertex 90.7 -53.1 -29.2
endloop
endfacet
facet normal 0.192 -0.829 -0.525
outer loop
vertex 90.6 -54.3 -27.4
vertex 86.1 -51.8 -33
vertex 88.4 -51.9 -32
endloop
endfacet
facet normal 0.219 -0.813 -0.539
outer loop
vertex 90.6 -54.3 -27.4
vertex 81.5 -54.5 -30.8
vertex 86.1 -51.8 -33
endloop
endfacet
facet normal 0.207 -0.838 -0.505
outer loop
vertex 87.3 -56.8 -24.6
vertex 81.5 -54.5 -30.8
vertex 90.6 -54.3 -27.4
endloop
endfacet
facet normal 0.179 -0.856 -0.485
outer loop
vertex 87.3 -56.8 -24.6
vertex 82.4 -57.2 -25.7
vertex 81.5 -54.5 -30.8
endloop
endfacet
facet normal -0.187 0.98 -0.064
outer loop
vertex -104.2 -5 -31.6
vertex -106.3 -5.1 -27
vertex -101 -4.5 -33.3
endloop
endfacet
facet normal -0.84 0.391 -0.375
outer loop
vertex -107.4 -6.6 -26.1
vertex -106.3 -5.1 -27
vertex -104.2 -5 -31.6
endloop
endfacet
facet normal -0.717 0.637 0.283
outer loop
vertex -108.1 -9.7 -21.2
vertex -107.4 -9.4 -20.1
vertex -106.3 -5.1 -27
endloop
endfacet
facet normal -0.651 0.68 0.337
outer loop
vertex -108.1 -9.7 -21.2
vertex -106.3 -5.1 -27
vertex -107.4 -6.6 -26.1
endloop
endfacet
facet normal -0.611 0.19 0.769
outer loop
vertex -104.8 -15.6 -16.5
vertex -103.7 -15.3 -15.7
vertex -107.4 -9.4 -20.1
endloop
endfacet
facet normal -0.839 -0.036 0.544
outer loop
vertex -104.8 -15.6 -16.5
vertex -107.4 -9.4 -20.1
vertex -108.1 -9.7 -21.2
endloop
endfacet
facet normal -0.48 -0.576 0.662
outer loop
vertex -98.3 -20.6 -16.4
vertex -99.1 -18.9 -15.5
vertex -103.7 -15.3 -15.7
endloop
endfacet
facet normal -0.408 -0.515 0.754
outer loop
vertex -98.3 -20.6 -16.4
vertex -103.7 -15.3 -15.7
vertex -104.8 -15.6 -16.5
endloop
endfacet
facet normal 0.206 -0.38 0.902
outer loop
vertex -98.3 -20.6 -16.4
vertex -93.9 -21.3 -17.7
vertex -99.1 -18.9 -15.5
endloop
endfacet
facet normal 0.604 -0.549 0.578
outer loop
vertex -92.9 -22.2 -19.6
vertex -89.6 -21.2 -22.1
vertex -93.9 -21.3 -17.7
endloop
endfacet
facet normal -0.021 -0.908 0.419
outer loop
vertex -92.9 -22.2 -19.6
vertex -93.9 -21.3 -17.7
vertex -98.3 -20.6 -16.4
endloop
endfacet
facet normal 0.447 -0.86 0.247
outer loop
vertex -89.1 -21.6 -24.4
vertex -89.6 -21.2 -22.1
vertex -92.9 -22.2 -19.6
endloop
endfacet
facet normal 0.903 -0.346 0.256
outer loop
vertex -89.1 -21.6 -24.4
vertex -87.1 -18.9 -27.8
vertex -89.6 -21.2 -22.1
endloop
endfacet
facet normal 0.584 -0.767 -0.265
outer loop
vertex -87.7 -18.7 -29.7
vertex -87.1 -18.9 -27.8
vertex -89.1 -21.6 -24.4
endloop
endfacet
facet normal 0.674 -0.518 -0.527
outer loop
vertex -88.8 -14.9 -33.9
vertex -87.7 -15.2 -32.2
vertex -87.1 -18.9 -27.8
endloop
endfacet
facet normal 0.95 -0.064 -0.307
outer loop
vertex -88.8 -14.9 -33.9
vertex -87.1 -18.9 -27.8
vertex -87.7 -18.7 -29.7
endloop
endfacet
facet normal 0.839 0.195 -0.508
outer loop
vertex -88.8 -14.9 -33.9
vertex -90.6 -10.8 -35.3
vertex -87.7 -15.2 -32.2
endloop
endfacet
facet normal 0.349 -0.162 -0.923
outer loop
vertex -92.7 -10.2 -36.2
vertex -90.6 -10.8 -35.3
vertex -88.8 -14.9 -33.9
endloop
endfacet
facet normal 0.458 0.507 -0.73
outer loop
vertex -92.7 -10.2 -36.2
vertex -95.4 -6.9 -35.6
vertex -90.6 -10.8 -35.3
endloop
endfacet
facet normal 0.102 0.258 -0.961
outer loop
vertex -97.8 -6.7 -35.8
vertex -95.4 -6.9 -35.6
vertex -92.7 -10.2 -36.2
endloop
endfacet
facet normal 0.115 0.814 -0.569
outer loop
vertex -97.8 -6.7 -35.8
vertex -101 -4.5 -33.3
vertex -95.4 -6.9 -35.6
endloop
endfacet
facet normal -0.484 0.249 -0.839
outer loop
vertex -104.2 -5 -31.6
vertex -101 -4.5 -33.3
vertex -97.8 -6.7 -35.8
endloop
endfacet
facet normal -0.456 -0.724 -0.517
outer loop
vertex -89.4 -18.7 -28.2
vertex -87.7 -18.7 -29.7
vertex -89.1 -21.6 -24.4
endloop
endfacet
facet normal -0.506 -0.705 -0.498
outer loop
vertex -91.2 -20.8 -23.4
vertex -89.4 -18.7 -28.2
vertex -89.1 -21.6 -24.4
endloop
endfacet
facet normal -0.509 -0.7 -0.5
outer loop
vertex -90 -15.1 -32.4
vertex -88.8 -14.9 -33.9
vertex -87.7 -18.7 -29.7
endloop
endfacet
facet normal -0.471 -0.702 -0.534
outer loop
vertex -90 -15.1 -32.4
vertex -87.7 -18.7 -29.7
vertex -89.4 -18.7 -28.2
endloop
endfacet
facet normal -0.504 -0.713 -0.488
outer loop
vertex -91.2 -20.8 -23.4
vertex -89.1 -21.6 -24.4
vertex -92.9 -22.2 -19.6
endloop
endfacet
facet normal -0.507 -0.71 -0.488
outer loop
vertex -95.1 -20.7 -19.5
vertex -91.2 -20.8 -23.4
vertex -92.9 -22.2 -19.6
endloop
endfacet
facet normal -0.504 -0.706 -0.497
outer loop
vertex -98.3 -20.6 -16.4
vertex -95.1 -20.7 -19.5
vertex -92.9 -22.2 -19.6
endloop
endfacet
facet normal -0.523 -0.683 -0.509
outer loop
vertex -94.1 -10.1 -34.9
vertex -88.8 -14.9 -33.9
vertex -90 -15.1 -32.4
endloop
endfacet
facet normal -0.522 -0.683 -0.51
outer loop
vertex -92.7 -10.2 -36.2
vertex -88.8 -14.9 -33.9
vertex -94.1 -10.1 -34.9
endloop
endfacet
facet normal -0.523 -0.677 -0.518
outer loop
vertex -99.8 -18.6 -17.5
vertex -95.1 -20.7 -19.5
vertex -98.3 -20.6 -16.4
endloop
endfacet
facet normal -0.516 -0.694 -0.502
outer loop
vertex -97.8 -6.7 -35.8
vertex -92.7 -10.2 -36.2
vertex -94.1 -10.1 -34.9
endloop
endfacet
facet normal -0.512 -0.676 -0.531
outer loop
vertex -104.8 -15.6 -16.5
vertex -99.8 -18.6 -17.5
vertex -98.3 -20.6 -16.4
endloop
endfacet
facet normal -0.513 -0.693 -0.507
outer loop
vertex -100.7 -6.6 -33
vertex -97.8 -6.7 -35.8
vertex -94.1 -10.1 -34.9
endloop
endfacet
facet normal -0.514 -0.686 -0.514
outer loop
vertex -103.9 -15 -18.2
vertex -99.8 -18.6 -17.5
vertex -104.8 -15.6 -16.5
endloop
endfacet
facet normal -0.509 -0.691 -0.513
outer loop
vertex -106.3 -11 -21.2
vertex -103.9 -15 -18.2
vertex -104.8 -15.6 -16.5
endloop
endfacet
facet normal -0.518 -0.685 -0.512
outer loop
vertex -104.2 -5 -31.6
vertex -97.8 -6.7 -35.8
vertex -100.7 -6.6 -33
endloop
endfacet
facet normal -0.501 -0.693 -0.519
outer loop
vertex -108.1 -9.7 -21.2
vertex -106.3 -11 -21.2
vertex -104.8 -15.6 -16.5
endloop
endfacet
facet normal -0.518 -0.688 -0.509
outer loop
vertex -104.2 -5 -31.6
vertex -100.7 -6.6 -33
vertex -105.7 -7.2 -27.1
endloop
endfacet
facet normal -0.506 -0.701 -0.503
outer loop
vertex -108.1 -9.7 -21.2
vertex -105.7 -7.2 -27.1
vertex -106.3 -11 -21.2
endloop
endfacet
facet normal -0.536 -0.677 -0.505
outer loop
vertex -107.4 -6.6 -26.1
vertex -105.7 -7.2 -27.1
vertex -108.1 -9.7 -21.2
endloop
endfacet
facet normal -0.537 -0.674 -0.508
outer loop
vertex -107.4 -6.6 -26.1
vertex -104.2 -5 -31.6
vertex -105.7 -7.2 -27.1
endloop
endfacet
facet normal 0.515 0.692 0.505
outer loop
vertex -89 -18.8 -26
vertex -89.6 -21.2 -22.1
vertex -87.1 -18.9 -27.8
endloop
endfacet
facet normal 0.515 0.689 0.509
outer loop
vertex -89.3 -14.3 -31.8
vertex -87.1 -18.9 -27.8
vertex -87.7 -15.2 -32.2
endloop
endfacet
facet normal 0.517 0.689 0.508
outer loop
vertex -89.3 -14.3 -31.8
vertex -89 -18.8 -26
vertex -87.1 -18.9 -27.8
endloop
endfacet
facet normal 0.502 0.7 0.507
outer loop
vertex -91.7 -20.2 -21.4
vertex -93.9 -21.3 -17.7
vertex -89.6 -21.2 -22.1
endloop
endfacet
facet normal 0.502 0.7 0.508
outer loop
vertex -91.7 -20.2 -21.4
vertex -89.6 -21.2 -22.1
vertex -89 -18.8 -26
endloop
endfacet
facet normal 0.516 0.694 0.502
outer loop
vertex -89.3 -14.3 -31.8
vertex -87.7 -15.2 -32.2
vertex -90.6 -10.8 -35.3
endloop
endfacet
facet normal 0.516 0.687 0.511
outer loop
vertex -96 -19.5 -18
vertex -93.9 -21.3 -17.7
vertex -91.7 -20.2 -21.4
endloop
endfacet
facet normal 0.508 0.696 0.507
outer loop
vertex -94.1 -8.9 -34.4
vertex -89.3 -14.3 -31.8
vertex -90.6 -10.8 -35.3
endloop
endfacet
facet normal 0.527 0.696 0.487
outer loop
vertex -99.1 -18.9 -15.5
vertex -93.9 -21.3 -17.7
vertex -96 -19.5 -18
endloop
endfacet
facet normal 0.502 0.661 0.558
outer loop
vertex -95.4 -6.9 -35.6
vertex -94.1 -8.9 -34.4
vertex -90.6 -10.8 -35.3
endloop
endfacet
facet normal 0.523 0.705 0.48
outer loop
vertex -101.9 -15.8 -17
vertex -99.1 -18.9 -15.5
vertex -96 -19.5 -18
endloop
endfacet
facet normal 0.533 0.707 0.466
outer loop
vertex -103.7 -15.3 -15.7
vertex -99.1 -18.9 -15.5
vertex -101.9 -15.8 -17
endloop
endfacet
facet normal 0.52 0.662 0.54
outer loop
vertex -100.1 -5.9 -32.3
vertex -94.1 -8.9 -34.4
vertex -95.4 -6.9 -35.6
endloop
endfacet
facet normal 0.507 0.692 0.513
outer loop
vertex -101 -4.5 -33.3
vertex -100.1 -5.9 -32.3
vertex -95.4 -6.9 -35.6
endloop
endfacet
facet normal 0.542 0.686 0.486
outer loop
vertex -105.1 -11.5 -19.5
vertex -103.7 -15.3 -15.7
vertex -101.9 -15.8 -17
endloop
endfacet
facet normal 0.503 0.697 0.511
outer loop
vertex -107.4 -9.4 -20.1
vertex -105.1 -11.5 -19.5
vertex -105.9 -7.7 -23.9
endloop
endfacet
facet normal 0.503 0.697 0.512
outer loop
vertex -107.4 -9.4 -20.1
vertex -103.7 -15.3 -15.7
vertex -105.1 -11.5 -19.5
endloop
endfacet
facet normal 0.499 0.726 0.474
outer loop
vertex -106.3 -5.1 -27
vertex -103.9 -5.9 -28.3
vertex -100.1 -5.9 -32.3
endloop
endfacet
facet normal 0.519 0.692 0.502
outer loop
vertex -106.3 -5.1 -27
vertex -100.1 -5.9 -32.3
vertex -101 -4.5 -33.3
endloop
endfacet
facet normal 0.514 0.689 0.511
outer loop
vertex -106.3 -5.1 -27
vertex -107.4 -9.4 -20.1
vertex -105.9 -7.7 -23.9
endloop
endfacet
facet normal 0.509 0.691 0.514
outer loop
vertex -106.3 -5.1 -27
vertex -105.9 -7.7 -23.9
vertex -103.9 -5.9 -28.3
endloop
endfacet
facet normal 0.44 -0.795 0.418
outer loop
vertex -100.7 -6.6 -33
vertex -100.1 -5.9 -32.3
vertex -103.9 -5.9 -28.3
endloop
endfacet
facet normal 0.539 -0.836 -0.097
outer loop
vertex -105.7 -7.2 -27.1
vertex -103.9 -5.9 -28.3
vertex -105.9 -7.7 -23.9
endloop
endfacet
facet normal 0.698 -0.464 0.545
outer loop
vertex -105.7 -7.2 -27.1
vertex -100.7 -6.6 -33
vertex -103.9 -5.9 -28.3
endloop
endfacet
facet normal 0.598 -0.55 -0.584
outer loop
vertex -106.3 -11 -21.2
vertex -105.9 -7.7 -23.9
vertex -105.1 -11.5 -19.5
endloop
endfacet
facet normal 0.996 -0.08 0.05
outer loop
vertex -106.3 -11 -21.2
vertex -105.7 -7.2 -27.1
vertex -105.9 -7.7 -23.9
endloop
endfacet
facet normal 0.457 -0.168 -0.874
outer loop
vertex -103.9 -15 -18.2
vertex -105.1 -11.5 -19.5
vertex -101.9 -15.8 -17
endloop
endfacet
facet normal 0.825 0.075 -0.56
outer loop
vertex -103.9 -15 -18.2
vertex -106.3 -11 -21.2
vertex -105.1 -11.5 -19.5
endloop
endfacet
facet normal 0.581 0.544 -0.606
outer loop
vertex -99.8 -18.6 -17.5
vertex -103.9 -15 -18.2
vertex -101.9 -15.8 -17
endloop
endfacet
facet normal -0.107 0.096 -0.99
outer loop
vertex -99.8 -18.6 -17.5
vertex -101.9 -15.8 -17
vertex -96 -19.5 -18
endloop
endfacet
facet normal -0.472 0.528 -0.706
outer loop
vertex -95.1 -20.7 -19.5
vertex -96 -19.5 -18
vertex -91.7 -20.2 -21.4
endloop
endfacet
facet normal 0.115 0.808 -0.577
outer loop
vertex -95.1 -20.7 -19.5
vertex -99.8 -18.6 -17.5
vertex -96 -19.5 -18
endloop
endfacet
facet normal -0.322 0.881 -0.345
outer loop
vertex -91.2 -20.8 -23.4
vertex -95.1 -20.7 -19.5
vertex -91.7 -20.2 -21.4
endloop
endfacet
facet normal -0.821 0.458 -0.342
outer loop
vertex -91.2 -20.8 -23.4
vertex -91.7 -20.2 -21.4
vertex -89 -18.8 -26
endloop
endfacet
facet normal -0.968 0.172 0.184
outer loop
vertex -89.4 -18.7 -28.2
vertex -89 -18.8 -26
vertex -89.3 -14.3 -31.8
endloop
endfacet
facet normal -0.57 0.81 0.14
outer loop
vertex -89.4 -18.7 -28.2
vertex -91.2 -20.8 -23.4
vertex -89 -18.8 -26
endloop
endfacet
facet normal -0.813 0.38 0.442
outer loop
vertex -90 -15.1 -32.4
vertex -89.4 -18.7 -28.2
vertex -89.3 -14.3 -31.8
endloop
endfacet
facet normal -0.682 -0.281 0.675
outer loop
vertex -94.1 -10.1 -34.9
vertex -89.3 -14.3 -31.8
vertex -94.1 -8.9 -34.4
endloop
endfacet
facet normal -0.591 -0.084 0.802
outer loop
vertex -94.1 -10.1 -34.9
vertex -90 -15.1 -32.4
vertex -89.3 -14.3 -31.8
endloop
endfacet
facet normal 0.062 -0.384 0.921
outer loop
vertex -100.7 -6.6 -33
vertex -94.1 -10.1 -34.9
vertex -94.1 -8.9 -34.4
endloop
endfacet
facet normal -0.077 -0.671 0.737
outer loop
vertex -100.7 -6.6 -33
vertex -94.1 -8.9 -34.4
vertex -100.1 -5.9 -32.3
endloop
endfacet
facet normal -0.743 0.661 -0.105
outer loop
vertex -107 -12.7 -26.8
vertex -104.1 -9 -24
vertex -101.7 -7.1 -29
endloop
endfacet
facet normal -0.746 0.651 -0.142
outer loop
vertex -107 -12.7 -26.8
vertex -101.7 -7.1 -29
vertex -104.5 -10.9 -31.7
endloop
endfacet
facet normal -0.838 0.323 0.44
outer loop
vertex -107 -12.7 -26.8
vertex -103.5 -11.8 -20.8
vertex -104.1 -9 -24
endloop
endfacet
facet normal -0.856 0.221 0.466
outer loop
vertex -105.8 -16.7 -22.7
vertex -103.5 -11.8 -20.8
vertex -107 -12.7 -26.8
endloop
endfacet
facet normal -0.62 -0.013 0.784
outer loop
vertex -105.8 -16.7 -22.7
vertex -100.9 -15.2 -18.8
vertex -103.5 -11.8 -20.8
endloop
endfacet
facet normal -0.536 -0.301 0.789
outer loop
vertex -101.9 -20.5 -21.5
vertex -100.9 -15.2 -18.8
vertex -105.8 -16.7 -22.7
endloop
endfacet
facet normal -0.105 -0.436 0.894
outer loop
vertex -101.9 -20.5 -21.5
vertex -96.1 -18.2 -19.7
vertex -100.9 -15.2 -18.8
endloop
endfacet
facet normal 0.053 -0.695 0.717
outer loop
vertex -97 -22.5 -23.8
vertex -96.1 -18.2 -19.7
vertex -101.9 -20.5 -21.5
endloop
endfacet
facet normal 0.482 -0.655 0.582
outer loop
vertex -97 -22.5 -23.8
vertex -91.8 -18.5 -23.6
vertex -96.1 -18.2 -19.7
endloop
endfacet
facet normal 0.585 -0.773 0.246
outer loop
vertex -93.7 -21.5 -28.5
vertex -91.8 -18.5 -23.6
vertex -97 -22.5 -23.8
endloop
endfacet
facet normal 0.864 -0.502 -0.028
outer loop
vertex -93.7 -21.5 -28.5
vertex -90.5 -16 -28.4
vertex -91.8 -18.5 -23.6
endloop
endfacet
facet normal 0.819 -0.114 -0.562
outer loop
vertex -93.5 -18.8 -32.2
vertex -92.4 -11.9 -32
vertex -90.5 -16 -28.4
endloop
endfacet
facet normal 0.826 -0.475 -0.302
outer loop
vertex -93.5 -18.8 -32.2
vertex -90.5 -16 -28.4
vertex -93.7 -21.5 -28.5
endloop
endfacet
facet normal 0.745 -0.1 -0.66
outer loop
vertex -95.3 -15.7 -34.7
vertex -92.4 -11.9 -32
vertex -93.5 -18.8 -32.2
endloop
endfacet
facet normal 0.331 0.4 -0.855
outer loop
vertex -99.9 -12.1 -35
vertex -97 -8.3 -32.1
vertex -92.4 -11.9 -32
endloop
endfacet
facet normal 0.338 0.36 -0.87
outer loop
vertex -99.9 -12.1 -35
vertex -92.4 -11.9 -32
vertex -95.3 -15.7 -34.7
endloop
endfacet
facet normal -0.258 0.703 -0.663
outer loop
vertex -99.9 -12.1 -35
vertex -101.7 -7.1 -29
vertex -97 -8.3 -32.1
endloop
endfacet
facet normal -0.296 0.688 -0.662
outer loop
vertex -104.5 -10.9 -31.7
vertex -101.7 -7.1 -29
vertex -99.9 -12.1 -35
endloop
endfacet
facet normal -0.521 -0.676 -0.521
outer loop
vertex -95.8 -20.5 -27.7
vertex -93.5 -18.8 -32.2
vertex -93.7 -21.5 -28.5
endloop
endfacet
facet normal -0.526 -0.698 -0.486
outer loop
vertex -96.1 -16.7 -32.4
vertex -95.3 -15.7 -34.7
vertex -93.5 -18.8 -32.2
endloop
endfacet
facet normal -0.512 -0.684 -0.52
outer loop
vertex -96.1 -16.7 -32.4
vertex -93.5 -18.8 -32.2
vertex -95.8 -20.5 -27.7
endloop
endfacet
facet normal -0.52 -0.684 -0.511
outer loop
vertex -95.8 -20.5 -27.7
vertex -93.7 -21.5 -28.5
vertex -97 -22.5 -23.8
endloop
endfacet
facet normal -0.52 -0.684 -0.511
outer loop
vertex -99.6 -20.3 -24.1
vertex -95.8 -20.5 -27.7
vertex -97 -22.5 -23.8
endloop
endfacet
facet normal -0.52 -0.684 -0.512
outer loop
vertex -99.6 -20.3 -24.1
vertex -97 -22.5 -23.8
vertex -101.9 -20.5 -21.5
endloop
endfacet
facet normal -0.523 -0.704 -0.48
outer loop
vertex -99.9 -12.1 -35
vertex -96.1 -16.7 -32.4
vertex -100.8 -13 -32.7
endloop
endfacet
facet normal -0.519 -0.703 -0.486
outer loop
vertex -99.9 -12.1 -35
vertex -95.3 -15.7 -34.7
vertex -96.1 -16.7 -32.4
endloop
endfacet
facet normal -0.528 -0.673 -0.518
outer loop
vertex -102.8 -18.1 -23.7
vertex -99.6 -20.3 -24.1
vertex -101.9 -20.5 -21.5
endloop
endfacet
facet normal -0.497 -0.68 -0.539
outer loop
vertex -105.8 -16.7 -22.7
vertex -102.8 -18.1 -23.7
vertex -101.9 -20.5 -21.5
endloop
endfacet
facet normal -0.497 -0.696 -0.518
outer loop
vertex -104.7 -15.4 -25.5
vertex -102.8 -18.1 -23.7
vertex -105.8 -16.7 -22.7
endloop
endfacet
facet normal -0.528 -0.701 -0.481
outer loop
vertex -104.5 -10.9 -31.7
vertex -99.9 -12.1 -35
vertex -100.8 -13 -32.7
endloop
endfacet
facet normal -0.524 -0.679 -0.514
outer loop
vertex -104.5 -10.9 -31.7
vertex -100.8 -13 -32.7
vertex -104.4 -13.1 -28.9
endloop
endfacet
facet normal -0.518 -0.687 -0.51
outer loop
vertex -107 -12.7 -26.8
vertex -104.4 -13.1 -28.9
vertex -104.7 -15.4 -25.5
endloop
endfacet
facet normal -0.511 -0.685 -0.519
outer loop
vertex -107 -12.7 -26.8
vertex -104.7 -15.4 -25.5
vertex -105.8 -16.7 -22.7
endloop
endfacet
facet normal -0.521 -0.68 -0.516
outer loop
vertex -107 -12.7 -26.8
vertex -104.5 -10.9 -31.7
vertex -104.4 -13.1 -28.9
endloop
endfacet
facet normal 0.519 0.687 0.509
outer loop
vertex -101.7 -7.1 -29
vertex -90.5 -16 -28.4
vertex -92.4 -11.9 -32
endloop
endfacet
facet normal 0.518 0.676 0.524
outer loop
vertex -101.7 -7.1 -29
vertex -92.4 -11.9 -32
vertex -97 -8.3 -32.1
endloop
endfacet
facet normal 0.522 0.69 0.501
outer loop
vertex -101.7 -7.1 -29
vertex -91.8 -18.5 -23.6
vertex -90.5 -16 -28.4
endloop
endfacet
facet normal 0.513 0.688 0.513
outer loop
vertex -101.7 -7.1 -29
vertex -96.1 -18.2 -19.7
vertex -91.8 -18.5 -23.6
endloop
endfacet
facet normal 0.524 0.687 0.504
outer loop
vertex -101.7 -7.1 -29
vertex -100.9 -15.2 -18.8
vertex -96.1 -18.2 -19.7
endloop
endfacet
facet normal 0.513 0.691 0.509
outer loop
vertex -104.1 -9 -24
vertex -103.5 -11.8 -20.8
vertex -100.9 -15.2 -18.8
endloop
endfacet
facet normal 0.513 0.691 0.509
outer loop
vertex -104.1 -9 -24
vertex -100.9 -15.2 -18.8
vertex -101.7 -7.1 -29
endloop
endfacet
facet normal 0.707 -0.299 0.64
outer loop
vertex -100.8 -13 -32.7
vertex -102 -12.2 -31
vertex -103.4 -12.3 -29.5
endloop
endfacet
facet normal 0.61 -0.792 -0.039
outer loop
vertex -104.4 -13.1 -28.9
vertex -103.4 -12.3 -29.5
vertex -104.2 -13 -27.8
endloop
endfacet
facet normal 0.678 -0.373 0.633
outer loop
vertex -104.4 -13.1 -28.9
vertex -100.8 -13 -32.7
vertex -103.4 -12.3 -29.5
endloop
endfacet
facet normal 0.907 -0.4 -0.129
outer loop
vertex -104.4 -13.1 -28.9
vertex -104.2 -13 -27.8
vertex -104.4 -14 -26.1
endloop
endfacet
facet normal 0.725 -0.397 -0.564
outer loop
vertex -104.7 -15.4 -25.5
vertex -104.4 -14 -26.1
vertex -104 -15.4 -24.6
endloop
endfacet
facet normal 0.968 -0.24 -0.077
outer loop
vertex -104.7 -15.4 -25.5
vertex -104.4 -13.1 -28.9
vertex -104.4 -14 -26.1
endloop
endfacet
facet normal 0.784 0.116 -0.61
outer loop
vertex -104.7 -15.4 -25.5
vertex -104 -15.4 -24.6
vertex -103 -16.9 -23.6
endloop
endfacet
facet normal 0.8 0.181 -0.573
outer loop
vertex -102.8 -18.1 -23.7
vertex -104.7 -15.4 -25.5
vertex -103 -16.9 -23.6
endloop
endfacet
facet normal 0.391 0.141 -0.91
outer loop
vertex -102.8 -18.1 -23.7
vertex -103 -16.9 -23.6
vertex -101.6 -18.2 -23.2
endloop
endfacet
facet normal 0.212 0.549 -0.808
outer loop
vertex -99.6 -20.3 -24.1
vertex -101.6 -18.2 -23.2
vertex -99.9 -19.3 -23.5
endloop
endfacet
facet normal 0.344 0.627 -0.699
outer loop
vertex -99.6 -20.3 -24.1
vertex -102.8 -18.1 -23.7
vertex -101.6 -18.2 -23.2
endloop
endfacet
facet normal -0.22 0.452 -0.864
outer loop
vertex -99.6 -20.3 -24.1
vertex -99.9 -19.3 -23.5
vertex -98.2 -20 -24.3
endloop
endfacet
facet normal -0.195 0.941 -0.276
outer loop
vertex -95.8 -20.5 -27.7
vertex -98.2 -20 -24.3
vertex -96.7 -20.1 -25.7
endloop
endfacet
facet normal -0.794 0.419 -0.441
outer loop
vertex -95.8 -20.5 -27.7
vertex -96.7 -20.1 -25.7
vertex -95.6 -19.7 -27.3
endloop
endfacet
facet normal -0.241 0.921 -0.306
outer loop
vertex -95.8 -20.5 -27.7
vertex -99.6 -20.3 -24.1
vertex -98.2 -20 -24.3
endloop
endfacet
facet normal -0.945 0.301 -0.129
outer loop
vertex -95.8 -20.5 -27.7
vertex -95.6 -19.7 -27.3
vertex -95.1 -18.9 -29.1
endloop
endfacet
facet normal -0.456 0.691 0.561
outer loop
vertex -95.8 -20.5 -27.7
vertex -95.1 -18.9 -29.1
vertex -95.1 -17.6 -30.7
endloop
endfacet
facet normal -0.377 0.708 0.597
outer loop
vertex -96.1 -16.7 -32.4
vertex -95.8 -20.5 -27.7
vertex -95.1 -17.6 -30.7
endloop
endfacet
facet normal -0.881 -0.108 0.461
outer loop
vertex -96.1 -16.7 -32.4
vertex -95.1 -17.6 -30.7
vertex -95.9 -16.2 -31.9
endloop
endfacet
facet normal -0.736 -0.308 0.602
outer loop
vertex -96.1 -16.7 -32.4
vertex -95.9 -16.2 -31.9
vertex -97.1 -14.7 -32.6
endloop
endfacet
facet normal 0.024 0.112 0.993
outer loop
vertex -100.8 -13 -32.7
vertex -96.1 -16.7 -32.4
vertex -97.1 -14.7 -32.6
endloop
endfacet
facet normal 0.029 0.121 0.992
outer loop
vertex -100.8 -13 -32.7
vertex -97.1 -14.7 -32.6
vertex -98.7 -13.5 -32.7
endloop
endfacet
facet normal -0.181 -0.759 0.626
outer loop
vertex -100.8 -13 -32.7
vertex -98.7 -13.5 -32.7
vertex -100.4 -12.6 -32.1
endloop
endfacet
facet normal 0.123 -0.862 0.492
outer loop
vertex -100.8 -13 -32.7
vertex -100.4 -12.6 -32.1
vertex -102 -12.2 -31
endloop
endfacet
facet normal -0.533 -0.656 -0.533
outer loop
vertex -95.2 -17.6 -30.6
vertex -95.1 -17.6 -30.7
vertex -95.1 -18.9 -29.1
endloop
endfacet
facet normal -0.497 -0.711 -0.497
outer loop
vertex -95.9 -16.2 -31.9
vertex -95.1 -17.6 -30.7
vertex -95.2 -17.6 -30.6
endloop
endfacet
facet normal -0.067 -0.998 0
outer loop
vertex -98.2 -20 -24.4
vertex -96.7 -20.1 -25.7
vertex -98.2 -20 -24.3
endloop
endfacet
facet normal 0.504 0 -0.864
outer loop
vertex -97.1 -14.8 -32.6
vertex -97.1 -14.7 -32.6
vertex -95.9 -16.2 -31.9
endloop
endfacet
facet normal -0.381 -0.925 0
outer loop
vertex -99.9 -19.3 -23.5
vertex -98.2 -20 -24.4
vertex -98.2 -20 -24.3
endloop
endfacet
facet normal -0.631 -0.776 0
outer loop
vertex -98.7 -13.5 -32.7
vertex -97.1 -14.8 -32.6
vertex -98.7 -13.5 -32.6
endloop
endfacet
facet normal 0.062 0 -0.998
outer loop
vertex -98.7 -13.5 -32.7
vertex -97.1 -14.7 -32.6
vertex -97.1 -14.8 -32.6
endloop
endfacet
facet normal -0.543 -0.84 0
outer loop
vertex -101.6 -18.2 -23.2
vertex -101.6 -18.2 -23.3
vertex -99.9 -19.3 -23.5
endloop
endfacet
facet normal -0.468 -0.884 0
outer loop
vertex -100.4 -12.6 -32.1
vertex -98.7 -13.5 -32.7
vertex -98.7 -13.5 -32.6
endloop
endfacet
facet normal -0.68 -0.733 0
outer loop
vertex -103 -16.9 -23.6
vertex -103 -16.9 -23.7
vertex -101.6 -18.2 -23.3
endloop
endfacet
facet normal -0.68 -0.733 0
outer loop
vertex -103 -16.9 -23.6
vertex -101.6 -18.2 -23.3
vertex -101.6 -18.2 -23.2
endloop
endfacet
facet normal -0.832 -0.555 0
outer loop
vertex -104 -15.4 -24.6
vertex -103 -16.9 -23.7
vertex -103 -16.9 -23.6
endloop
endfacet
facet normal -0.577 -0.577 -0.577
outer loop
vertex -103.4 -12.3 -29.5
vertex -102 -12.2 -31
vertex -103.3 -12.4 -29.5
endloop
endfacet
facet normal -0.966 0 0.258
outer loop
vertex -104.4 -14 -26.1
vertex -104.4 -14.1 -26.1
vertex -104 -15.4 -24.6
endloop
endfacet
facet normal -0.6 -0.6 -0.529
outer loop
vertex -104.2 -13 -27.8
vertex -103.4 -12.3 -29.5
vertex -103.3 -12.4 -29.5
endloop
endfacet
facet normal -0.993 0 -0.117
outer loop
vertex -104.2 -13 -27.8
vertex -104.4 -14.1 -26.1
vertex -104.4 -14 -26.1
endloop
endfacet
facet normal -0.52 0.78 -0.347
outer loop
vertex -103.1 -12.8 -30.7
vertex -103.3 -12.4 -29.5
vertex -102 -12.2 -31
endloop
endfacet
facet normal -0.846 0.447 -0.29
outer loop
vertex -104.2 -13 -27.8
vertex -103.3 -12.4 -29.5
vertex -103.1 -12.8 -30.7
endloop
endfacet
facet normal -0.942 0.321 0.097
outer loop
vertex -104.7 -14.8 -26.7
vertex -104.4 -14.1 -26.1
vertex -104.2 -13 -27.8
endloop
endfacet
facet normal -0.952 0.055 0.302
outer loop
vertex -104.3 -16.2 -25.4
vertex -104 -15.4 -24.6
vertex -104.4 -14.1 -26.1
endloop
endfacet
facet normal -0.926 0.079 0.37
outer loop
vertex -104.3 -16.2 -25.4
vertex -104.4 -14.1 -26.1
vertex -104.7 -14.8 -26.7
endloop
endfacet
facet normal -0.783 -0.162 0.6
outer loop
vertex -103.3 -17.3 -24.2
vertex -103 -16.9 -23.7
vertex -104 -15.4 -24.6
endloop
endfacet
facet normal -0.835 -0.2 0.513
outer loop
vertex -103.3 -17.3 -24.2
vertex -104 -15.4 -24.6
vertex -104.3 -16.2 -25.4
endloop
endfacet
facet normal -0.564 -0.383 0.731
outer loop
vertex -102.1 -18.8 -24
vertex -101.6 -18.2 -23.3
vertex -103 -16.9 -23.7
endloop
endfacet
facet normal -0.611 -0.398 0.685
outer loop
vertex -102.1 -18.8 -24
vertex -103 -16.9 -23.7
vertex -103.3 -17.3 -24.2
endloop
endfacet
facet normal -0.305 -0.605 0.736
outer loop
vertex -99.9 -19.3 -23.5
vertex -101.6 -18.2 -23.3
vertex -102.1 -18.8 -24
endloop
endfacet
facet normal -0.018 -0.805 0.593
outer loop
vertex -98.9 -20.5 -25.1
vertex -98.2 -20 -24.4
vertex -99.9 -19.3 -23.5
endloop
endfacet
facet normal 0.322 -0.84 0.437
outer loop
vertex -97.2 -20.5 -26.1
vertex -96.7 -20.1 -25.7
vertex -98.2 -20 -24.4
endloop
endfacet
facet normal 0.235 -0.887 0.399
outer loop
vertex -97.2 -20.5 -26.1
vertex -98.2 -20 -24.4
vertex -98.9 -20.5 -25.1
endloop
endfacet
facet normal 0.492 -0.862 0.123
outer loop
vertex -95.7 -19.9 -28.3
vertex -95.6 -19.7 -27.3
vertex -96.7 -20.1 -25.7
endloop
endfacet
facet normal 0.544 -0.826 0.146
outer loop
vertex -95.7 -19.9 -28.3
vertex -96.7 -20.1 -25.7
vertex -97.2 -20.5 -26.1
endloop
endfacet
facet normal 0.863 -0.506 0.015
outer loop
vertex -95.1 -18.9 -29.1
vertex -95.6 -19.7 -27.3
vertex -95.7 -19.9 -28.3
endloop
endfacet
facet normal 0.816 -0.408 -0.408
outer loop
vertex -95.6 -18.1 -30.9
vertex -95.2 -17.6 -30.6
vertex -95.1 -18.9 -29.1
endloop
endfacet
facet normal 0.677 -0.29 -0.677
outer loop
vertex -96.6 -16.9 -32.3
vertex -95.9 -16.2 -31.9
vertex -95.2 -17.6 -30.6
endloop
endfacet
facet normal 0.723 -0.177 -0.668
outer loop
vertex -96.6 -16.9 -32.3
vertex -95.2 -17.6 -30.6
vertex -95.6 -18.1 -30.9
endloop
endfacet
facet normal 0.477 -0.03 -0.878
outer loop
vertex -97.5 -15.3 -32.8
vertex -97.1 -14.8 -32.6
vertex -95.9 -16.2 -31.9
endloop
endfacet
facet normal 0.492 0.005 -0.87
outer loop
vertex -97.5 -15.3 -32.8
vertex -95.9 -16.2 -31.9
vertex -96.6 -16.9 -32.3
endloop
endfacet
facet normal 0.188 0.231 -0.955
outer loop
vertex -98.7 -13.5 -32.6
vertex -97.1 -14.8 -32.6
vertex -97.5 -15.3 -32.8
endloop
endfacet
facet normal -0.021 0.455 -0.89
outer loop
vertex -100.7 -13.2 -32.4
vertex -100.4 -12.6 -32.1
vertex -98.7 -13.5 -32.6
endloop
endfacet
facet normal -0.413 0.564 -0.715
outer loop
vertex -103.1 -12.8 -30.7
vertex -100.4 -12.6 -32.1
vertex -100.7 -13.2 -32.4
endloop
endfacet
facet normal -0.443 0.415 -0.795
outer loop
vertex -103.1 -12.8 -30.7
vertex -102 -12.2 -31
vertex -100.4 -12.6 -32.1
endloop
endfacet
facet normal -0.628 -0.465 -0.624
outer loop
vertex -104.3 -14 -28.6
vertex -103.1 -12.8 -30.7
vertex -99.9 -14.3 -32.8
endloop
endfacet
facet normal -0.887 0.339 -0.313
outer loop
vertex -104.3 -14 -28.6
vertex -104.2 -13 -27.8
vertex -103.1 -12.8 -30.7
endloop
endfacet
facet normal -0.973 0.195 -0.123
outer loop
vertex -104.7 -14.8 -26.7
vertex -104.2 -13 -27.8
vertex -104.3 -14 -28.6
endloop
endfacet
facet normal -0.784 -0.615 0.089
outer loop
vertex -102.1 -18.8 -24
vertex -103.3 -17.3 -24.2
vertex -104.3 -16.2 -25.4
endloop
endfacet
facet normal -0.306 -0.687 0.659
outer loop
vertex -100.5 -19.8 -24.3
vertex -99.9 -19.3 -23.5
vertex -102.1 -18.8 -24
endloop
endfacet
facet normal -0.075 -0.82 0.568
outer loop
vertex -98.9 -20.5 -25.1
vertex -99.9 -19.3 -23.5
vertex -100.5 -19.8 -24.3
endloop
endfacet
facet normal -0.04 -0.957 -0.288
outer loop
vertex -96.4 -19.6 -29.2
vertex -95.7 -19.9 -28.3
vertex -97.2 -20.5 -26.1
endloop
endfacet
facet normal -0.187 -0.929 -0.318
outer loop
vertex -96.4 -19.6 -29.2
vertex -97.2 -20.5 -26.1
vertex -98.9 -20.5 -25.1
endloop
endfacet
facet normal 0.547 -0.698 -0.462
outer loop
vertex -95.6 -18.1 -30.9
vertex -95.1 -18.9 -29.1
vertex -95.7 -19.9 -28.3
endloop
endfacet
facet normal 0.342 -0.779 -0.526
outer loop
vertex -95.6 -18.1 -30.9
vertex -95.7 -19.9 -28.3
vertex -96.4 -19.6 -29.2
endloop
endfacet
facet normal 0.016 -0.753 -0.657
outer loop
vertex -96.6 -16.9 -32.3
vertex -95.6 -18.1 -30.9
vertex -96.4 -19.6 -29.2
endloop
endfacet
facet normal 0.063 0.152 -0.986
outer loop
vertex -99.9 -14.3 -32.8
vertex -98.7 -13.5 -32.6
vertex -97.5 -15.3 -32.8
endloop
endfacet
facet normal -0.156 -0.373 -0.915
outer loop
vertex -99.9 -14.3 -32.8
vertex -97.5 -15.3 -32.8
vertex -96.6 -16.9 -32.3
endloop
endfacet
facet normal -0.048 0.31 -0.949
outer loop
vertex -100.7 -13.2 -32.4
vertex -98.7 -13.5 -32.6
vertex -99.9 -14.3 -32.8
endloop
endfacet
facet normal -0.588 -0.137 -0.797
outer loop
vertex -100.7 -13.2 -32.4
vertex -99.9 -14.3 -32.8
vertex -103.1 -12.8 -30.7
endloop
endfacet
facet normal -0.454 -0.686 -0.568
outer loop
vertex -99.9 -14.3 -32.8
vertex -96.6 -16.9 -32.3
vertex -96.4 -19.6 -29.2
endloop
endfacet
facet normal -0.534 -0.725 -0.435
outer loop
vertex -102.1 -18.8 -24
vertex -98.9 -20.5 -25.1
vertex -100.5 -19.8 -24.3
endloop
endfacet
facet normal -0.535 -0.704 -0.467
outer loop
vertex -104.3 -16.2 -25.4
vertex -98.9 -20.5 -25.1
vertex -102.1 -18.8 -24
endloop
endfacet
facet normal -0.525 -0.687 -0.501
outer loop
vertex -104.3 -14 -28.6
vertex -99.9 -14.3 -32.8
vertex -96.4 -19.6 -29.2
endloop
endfacet
facet normal -0.532 -0.699 -0.478
outer loop
vertex -104.3 -14 -28.6
vertex -96.4 -19.6 -29.2
vertex -98.9 -20.5 -25.1
endloop
endfacet
facet normal -0.53 -0.699 -0.48
outer loop
vertex -104.3 -14 -28.6
vertex -98.9 -20.5 -25.1
vertex -104.3 -16.2 -25.4
endloop
endfacet
facet normal -0.722 -0.57 -0.392
outer loop
vertex -104.3 -14 -28.6
vertex -104.3 -16.2 -25.4
vertex -104.7 -14.8 -26.7
endloop
endfacet
facet normal 0.98 -0.149 0.129
outer loop
vertex 21.7 -29.1 -52.3
vertex 24.3 -15.9 -56.8
vertex 21.3 -29.4 -49.6
endloop
endfacet
facet normal 0.968 -0.228 -0.109
outer loop
vertex 21.7 -29.1 -52.3
vertex 24.1 -15.5 -59.4
vertex 24.3 -15.9 -56.8
endloop
endfacet
facet normal -0.007 -0.527 -0.85
outer loop
vertex 21.7 -29.1 -52.3
vertex 20.8 -30.7 -51.3
vertex 18.7 -31.8 -50.6
endloop
endfacet
facet normal -0.098 -0.461 -0.882
outer loop
vertex 1 -20 -54.8
vertex 18.7 -31.8 -50.6
vertex -0.2 -20.7 -54.3
endloop
endfacet
facet normal -0.094 -0.454 -0.886
outer loop
vertex 1.7 -18.7 -55.5
vertex 21.7 -29.1 -52.3
vertex 18.7 -31.8 -50.6
endloop
endfacet
facet normal -0.08 -0.439 -0.895
outer loop
vertex 1.7 -18.7 -55.5
vertex 18.7 -31.8 -50.6
vertex 1 -20 -54.8
endloop
endfacet
facet normal -0.091 -0.448 -0.889
outer loop
vertex 1.7 -18.7 -55.5
vertex 24.1 -15.5 -59.4
vertex 21.7 -29.1 -52.3
endloop
endfacet
facet normal -0.091 -0.449 -0.889
outer loop
vertex 1.7 -18.7 -55.5
vertex 22.5 -13.2 -60.4
vertex 24.1 -15.5 -59.4
endloop
endfacet
facet normal -0.099 -0.426 -0.899
outer loop
vertex 1.6 -17.2 -56.2
vertex 22.5 -13.2 -60.4
vertex 1.7 -18.7 -55.5
endloop
endfacet
facet normal -0.087 -0.47 -0.878
outer loop
vertex 0.7 -16.1 -56.7
vertex 22.5 -13.2 -60.4
vertex 1.6 -17.2 -56.2
endloop
endfacet
facet normal -0.097 -0.444 -0.891
outer loop
vertex -28 -22.6 -50.4
vertex -8.7 -18 -54.8
vertex -7.8 -19.2 -54.3
endloop
endfacet
facet normal -0.103 -0.426 -0.899
outer loop
vertex -28 -22.6 -50.4
vertex -8.8 -16.5 -55.5
vertex -8.7 -18 -54.8
endloop
endfacet
facet normal -0.092 -0.465 -0.881
outer loop
vertex -28 -22.6 -50.4
vertex -7.8 -19.2 -54.3
vertex -0.2 -20.7 -54.3
endloop
endfacet
facet normal -0.093 -0.454 -0.886
outer loop
vertex -28 -22.6 -50.4
vertex -0.2 -20.7 -54.3
vertex 18.7 -31.8 -50.6
endloop
endfacet
facet normal -0.046 -0.403 -0.914
outer loop
vertex -31.1 -20.2 -51.3
vertex -28 -22.6 -50.4
vertex -29.9 -21.7 -50.7
endloop
endfacet
facet normal -0.089 -0.459 -0.884
outer loop
vertex -31.3 -18.3 -52.3
vertex -8.8 -16.5 -55.5
vertex -28 -22.6 -50.4
endloop
endfacet
facet normal -0.112 -0.472 -0.875
outer loop
vertex -31.3 -18.3 -52.3
vertex -28 -22.6 -50.4
vertex -31.1 -20.2 -51.3
endloop
endfacet
facet normal -0.09 -0.45 -0.888
outer loop
vertex -28.3 -4.9 -59.4
vertex -8.8 -16.5 -55.5
vertex -31.3 -18.3 -52.3
endloop
endfacet
facet normal -0.079 -0.444 -0.893
outer loop
vertex -24.2 -3.5 -60.6
vertex -8.2 -15.2 -56.2
vertex -8.8 -16.5 -55.5
endloop
endfacet
facet normal -0.089 -0.455 -0.886
outer loop
vertex -24.2 -3.5 -60.6
vertex -6.8 -14.5 -56.7
vertex -8.2 -15.2 -56.2
endloop
endfacet
facet normal -0.1 -0.463 -0.881
outer loop
vertex -24.2 -3.5 -60.6
vertex -8.8 -16.5 -55.5
vertex -28.3 -4.9 -59.4
endloop
endfacet
facet normal -0.137 -0.382 -0.914
outer loop
vertex -26.2 -3.5 -60.3
vertex -24.2 -3.5 -60.6
vertex -28.3 -4.9 -59.4
endloop
endfacet
facet normal -0.091 -0.458 -0.884
outer loop
vertex -24.2 -3.5 -60.6
vertex 22.5 -13.2 -60.4
vertex -6.8 -14.5 -56.7
endloop
endfacet
facet normal -0.093 -0.438 -0.894
outer loop
vertex -6.8 -14.5 -56.7
vertex 22.5 -13.2 -60.4
vertex 0.7 -16.1 -56.7
endloop
endfacet
facet normal 0.89 -0.449 0.082
outer loop
vertex 20.8 -30.7 -51.3
vertex 21.7 -29.1 -52.3
vertex 21.3 -29.4 -49.6
endloop
endfacet
facet normal 0.604 -0.758 0.248
outer loop
vertex 18.7 -31.8 -50.6
vertex 21.3 -29.4 -49.6
vertex 19.3 -30.7 -48.7
endloop
endfacet
facet normal 0.527 -0.743 0.413
outer loop
vertex 18.7 -31.8 -50.6
vertex 20.8 -30.7 -51.3
vertex 21.3 -29.4 -49.6
endloop
endfacet
facet normal 0.047 -0.871 0.489
outer loop
vertex 18.7 -31.8 -50.6
vertex 19.3 -30.7 -48.7
vertex 17.2 -30.7 -48.5
endloop
endfacet
facet normal 0.997 0.017 -0.074
outer loop
vertex 24.1 -15.5 -59.4
vertex 24.2 -14 -57.7
vertex 24.3 -15.9 -56.8
endloop
endfacet
facet normal 0.803 0.471 -0.366
outer loop
vertex 22.5 -13.2 -60.4
vertex 23 -12.5 -58.4
vertex 24.2 -14 -57.7
endloop
endfacet
facet normal 0.825 0.399 -0.401
outer loop
vertex 22.5 -13.2 -60.4
vertex 24.2 -14 -57.7
vertex 24.1 -15.5 -59.4
endloop
endfacet
facet normal 0.427 0.815 -0.392
outer loop
vertex 22.5 -13.2 -60.4
vertex 21.1 -11.6 -58.6
vertex 23 -12.5 -58.4
endloop
endfacet
facet normal 0.083 0.477 0.875
outer loop
vertex 17.2 -30.7 -48.5
vertex 19.3 -30.7 -48.7
vertex 21.3 -29.4 -49.6
endloop
endfacet
facet normal 0.072 0.43 0.9
outer loop
vertex 21.1 -11.6 -58.6
vertex 24.3 -15.9 -56.8
vertex 24.2 -14 -57.7
endloop
endfacet
facet normal 0.157 0.518 0.841
outer loop
vertex 21.1 -11.6 -58.6
vertex 24.2 -14 -57.7
vertex 23 -12.5 -58.4
endloop
endfacet
facet normal 0.091 0.451 0.888
outer loop
vertex 1.2 -19 -52.8
vertex -0.2 -19.7 -52.3
vertex 17.2 -30.7 -48.5
endloop
endfacet
facet normal 0.093 0.456 0.885
outer loop
vertex 1.9 -17.7 -53.6
vertex 17.2 -30.7 -48.5
vertex 21.3 -29.4 -49.6
endloop
endfacet
facet normal 0.113 0.476 0.872
outer loop
vertex 1.9 -17.7 -53.6
vertex 1.2 -19 -52.8
vertex 17.2 -30.7 -48.5
endloop
endfacet
facet normal 0.09 0.453 0.887
outer loop
vertex 1.9 -17.7 -53.6
vertex 21.3 -29.4 -49.6
vertex 24.3 -15.9 -56.8
endloop
endfacet
facet normal 0.092 0.442 0.892
outer loop
vertex 1.9 -17.7 -53.6
vertex 24.3 -15.9 -56.8
vertex 21.1 -11.6 -58.6
endloop
endfacet
facet normal 0.099 0.426 0.899
outer loop
vertex 1.8 -16.2 -54.3
vertex 1.9 -17.7 -53.6
vertex 21.1 -11.6 -58.6
endloop
endfacet
facet normal 0.092 0.447 0.89
outer loop
vertex 0.8 -15 -54.8
vertex 1.8 -16.2 -54.3
vertex 21.1 -11.6 -58.6
endloop
endfacet
facet normal 0.085 0.469 0.879
outer loop
vertex -29.3 -21.1 -48.6
vertex -7.6 -18.1 -52.3
vertex -8.5 -17 -52.8
endloop
endfacet
facet normal 0.084 0.473 0.877
outer loop
vertex -29.3 -21.1 -48.6
vertex -8.5 -17 -52.8
vertex -8.6 -15.5 -53.6
endloop
endfacet
facet normal 0.093 0.432 0.897
outer loop
vertex -29.3 -21.1 -48.6
vertex -0.2 -19.7 -52.3
vertex -7.6 -18.1 -52.3
endloop
endfacet
facet normal 0.091 0.451 0.888
outer loop
vertex -29.3 -21.1 -48.6
vertex 17.2 -30.7 -48.5
vertex -0.2 -19.7 -52.3
endloop
endfacet
facet normal 0.091 0.456 0.885
outer loop
vertex -31.1 -18.8 -49.6
vertex -29.3 -21.1 -48.6
vertex -8.6 -15.5 -53.6
endloop
endfacet
facet normal 0.091 0.453 0.887
outer loop
vertex -28.6 -5.2 -56.8
vertex -31.1 -18.8 -49.6
vertex -8.6 -15.5 -53.6
endloop
endfacet
facet normal 0.084 0.442 0.893
outer loop
vertex -25.5 -2.4 -58.5
vertex -8.6 -15.5 -53.6
vertex -8 -14.2 -54.3
endloop
endfacet
facet normal 0.109 0.473 0.874
outer loop
vertex -25.5 -2.4 -58.5
vertex -8 -14.2 -54.3
vertex -6.6 -13.6 -54.8
endloop
endfacet
facet normal 0.087 0.445 0.891
outer loop
vertex -25.5 -2.4 -58.5
vertex -28.6 -5.2 -56.8
vertex -8.6 -15.5 -53.6
endloop
endfacet
facet normal 0.121 0.413 0.902
outer loop
vertex -25.5 -2.4 -58.5
vertex -27.7 -3.5 -57.7
vertex -28.6 -5.2 -56.8
endloop
endfacet
facet normal 0.09 0.446 0.891
outer loop
vertex -25.5 -2.4 -58.5
vertex -6.6 -13.6 -54.8
vertex 21.1 -11.6 -58.6
endloop
endfacet
facet normal 0.088 0.463 0.882
outer loop
vertex -6.6 -13.6 -54.8
vertex 0.8 -15 -54.8
vertex 21.1 -11.6 -58.6
endloop
endfacet
facet normal -0.169 -0.814 0.556
outer loop
vertex -28 -22.6 -50.4
vertex 17.2 -30.7 -48.5
vertex -29.3 -21.1 -48.6
endloop
endfacet
facet normal -0.179 -0.918 0.353
outer loop
vertex -28 -22.6 -50.4
vertex 18.7 -31.8 -50.6
vertex 17.2 -30.7 -48.5
endloop
endfacet
facet normal 0.179 0.913 -0.367
outer loop
vertex -24.2 -3.5 -60.6
vertex -25.5 -2.4 -58.5
vertex 21.1 -11.6 -58.6
endloop
endfacet
facet normal 0.168 0.798 -0.579
outer loop
vertex -24.2 -3.5 -60.6
vertex 21.1 -11.6 -58.6
vertex 22.5 -13.2 -60.4
endloop
endfacet
facet normal -0.996 -0.073 0.06
outer loop
vertex -31.1 -20.2 -51.3
vertex -31.1 -18.8 -49.6
vertex -31.3 -18.3 -52.3
endloop
endfacet
facet normal -0.804 -0.471 0.364
outer loop
vertex -29.9 -21.7 -50.7
vertex -29.3 -21.1 -48.6
vertex -31.1 -18.8 -49.6
endloop
endfacet
facet normal -0.789 -0.475 0.391
outer loop
vertex -29.9 -21.7 -50.7
vertex -31.1 -18.8 -49.6
vertex -31.1 -20.2 -51.3
endloop
endfacet
facet normal -0.445 -0.819 0.361
outer loop
vertex -28 -22.6 -50.4
vertex -29.3 -21.1 -48.6
vertex -29.9 -21.7 -50.7
endloop
endfacet
facet normal -0.894 0.446 -0.052
outer loop
vertex -28.3 -4.9 -59.4
vertex -28.6 -5.2 -56.8
vertex -27.7 -3.5 -57.7
endloop
endfacet
facet normal -0.511 0.807 -0.295
outer loop
vertex -26.2 -3.5 -60.3
vertex -27.7 -3.5 -57.7
vertex -25.5 -2.4 -58.5
endloop
endfacet
facet normal -0.619 0.699 -0.357
outer loop
vertex -26.2 -3.5 -60.3
vertex -28.3 -4.9 -59.4
vertex -27.7 -3.5 -57.7
endloop
endfacet
facet normal -0.075 0.864 -0.499
outer loop
vertex -24.2 -3.5 -60.6
vertex -26.2 -3.5 -60.3
vertex -25.5 -2.4 -58.5
endloop
endfacet
facet normal -0.964 0.238 0.116
outer loop
vertex -31.3 -18.3 -52.3
vertex -31.1 -18.8 -49.6
vertex -28.6 -5.2 -56.8
endloop
endfacet
facet normal -0.981 0.17 -0.094
outer loop
vertex -31.3 -18.3 -52.3
vertex -28.6 -5.2 -56.8
vertex -28.3 -4.9 -59.4
endloop
endfacet
facet normal -0.9 0.417 -0.125
outer loop
vertex 1 -20 -54.8
vertex 1.9 -17.7 -53.6
vertex 1.7 -18.7 -55.5
endloop
endfacet
facet normal -0.903 0.414 -0.117
outer loop
vertex 1 -20 -54.8
vertex 1.2 -19 -52.8
vertex 1.9 -17.7 -53.6
endloop
endfacet
facet normal -0.519 0.765 -0.382
outer loop
vertex -0.2 -20.7 -54.3
vertex -0.2 -19.7 -52.3
vertex 1.2 -19 -52.8
endloop
endfacet
facet normal -0.573 0.754 -0.32
outer loop
vertex -0.2 -20.7 -54.3
vertex 1.2 -19 -52.8
vertex 1 -20 -54.8
endloop
endfacet
facet normal 0.184 0.853 -0.488
outer loop
vertex -7.8 -19.2 -54.3
vertex -7.6 -18.1 -52.3
vertex -0.2 -19.7 -52.3
endloop
endfacet
facet normal 0.174 0.881 -0.44
outer loop
vertex -7.8 -19.2 -54.3
vertex -0.2 -19.7 -52.3
vertex -0.2 -20.7 -54.3
endloop
endfacet
facet normal 0.994 0.014 -0.112
outer loop
vertex -8.7 -18 -54.8
vertex -8.8 -16.5 -55.5
vertex -8.6 -15.5 -53.6
endloop
endfacet
facet normal 0.994 0.01 -0.105
outer loop
vertex -8.7 -18 -54.8
vertex -8.6 -15.5 -53.6
vertex -8.5 -17 -52.8
endloop
endfacet
facet normal 0.797 0.492 -0.351
outer loop
vertex -7.8 -19.2 -54.3
vertex -8.5 -17 -52.8
vertex -7.6 -18.1 -52.3
endloop
endfacet
facet normal 0.817 0.479 -0.321
outer loop
vertex -7.8 -19.2 -54.3
vertex -8.7 -18 -54.8
vertex -8.5 -17 -52.8
endloop
endfacet
facet normal 0.923 -0.373 0.099
outer loop
vertex -8.2 -15.2 -56.2
vertex -8.6 -15.5 -53.6
vertex -8.8 -16.5 -55.5
endloop
endfacet
facet normal 0.923 -0.373 0.099
outer loop
vertex -8.2 -15.2 -56.2
vertex -8 -14.2 -54.3
vertex -8.6 -15.5 -53.6
endloop
endfacet
facet normal 0.47 -0.816 0.337
outer loop
vertex -6.8 -14.5 -56.7
vertex -6.6 -13.6 -54.8
vertex -8 -14.2 -54.3
endloop
endfacet
facet normal 0.516 -0.779 0.356
outer loop
vertex -6.8 -14.5 -56.7
vertex -8 -14.2 -54.3
vertex -8.2 -15.2 -56.2
endloop
endfacet
facet normal -0.167 -0.884 0.436
outer loop
vertex -6.8 -14.5 -56.7
vertex 0.8 -15 -54.8
vertex -6.6 -13.6 -54.8
endloop
endfacet
facet normal -0.181 -0.847 0.5
outer loop
vertex -6.8 -14.5 -56.7
vertex 0.7 -16.1 -56.7
vertex 0.8 -15 -54.8
endloop
endfacet
facet normal -0.994 -0.014 0.112
outer loop
vertex 1.6 -17.2 -56.2
vertex 1.7 -18.7 -55.5
vertex 1.9 -17.7 -53.6
endloop
endfacet
facet normal -0.994 -0.014 0.112
outer loop
vertex 1.6 -17.2 -56.2
vertex 1.9 -17.7 -53.6
vertex 1.8 -16.2 -54.3
endloop
endfacet
facet normal -0.787 -0.515 0.339
outer loop
vertex 0.7 -16.1 -56.7
vertex 1.8 -16.2 -54.3
vertex 0.8 -15 -54.8
endloop
endfacet
facet normal -0.797 -0.496 0.345
outer loop
vertex 0.7 -16.1 -56.7
vertex 1.6 -17.2 -56.2
vertex 1.8 -16.2 -54.3
endloop
endfacet
facet normal -0.827 0.507 0.244
outer loop
vertex 110.3 30.1 30.1
vertex 111.4 31.8 30.3
vertex 110.5 31.1 28.7
endloop
endfacet
facet normal -0.244 0.637 0.731
outer loop
vertex 112.8 30.5 31.9
vertex 114.1 31.8 31.2
vertex 111.4 31.8 30.3
endloop
endfacet
facet normal -0.589 0.293 0.753
outer loop
vertex 112.8 30.5 31.9
vertex 111.4 31.8 30.3
vertex 110.3 30.1 30.1
endloop
endfacet
facet normal 0.785 0.468 0.405
outer loop
vertex 115.3 29.7 31.3
vertex 116.3 30.1 28.9
vertex 114.1 31.8 31.2
endloop
endfacet
facet normal 0.291 0.211 0.933
outer loop
vertex 115.3 29.7 31.3
vertex 114.1 31.8 31.2
vertex 112.8 30.5 31.9
endloop
endfacet
facet normal 0.818 -0.217 -0.532
outer loop
vertex 115.6 28.2 28.6
vertex 114.5 29.2 26.5
vertex 116.3 30.1 28.9
endloop
endfacet
facet normal 0.877 -0.371 0.304
outer loop
vertex 115.6 28.2 28.6
vertex 116.3 30.1 28.9
vertex 115.3 29.7 31.3
endloop
endfacet
facet normal 0.533 -0.621 -0.575
outer loop
vertex 113.3 27.8 26.9
vertex 114.5 29.2 26.5
vertex 115.6 28.2 28.6
endloop
endfacet
facet normal -0.047 -0.237 -0.97
outer loop
vertex 113.3 27.8 26.9
vertex 111.5 29.8 26.5
vertex 114.5 29.2 26.5
endloop
endfacet
facet normal -0.454 -0.549 -0.702
outer loop
vertex 110.7 28.8 27.8
vertex 111.5 29.8 26.5
vertex 113.3 27.8 26.9
endloop
endfacet
facet normal -0.93 -0.222 -0.292
outer loop
vertex 110.3 30.1 30.1
vertex 110.5 31.1 28.7
vertex 111.5 29.8 26.5
endloop
endfacet
facet normal -0.898 0.297 -0.324
outer loop
vertex 110.3 30.1 30.1
vertex 111.5 29.8 26.5
vertex 110.7 28.8 27.8
endloop
endfacet
facet normal -0.184 -0.872 0.454
outer loop
vertex 110.3 30.1 30.1
vertex 113.3 27.8 26.9
vertex 115.6 28.2 28.6
endloop
endfacet
facet normal -0.175 -0.87 0.461
outer loop
vertex 110.3 30.1 30.1
vertex 110.7 28.8 27.8
vertex 113.3 27.8 26.9
endloop
endfacet
facet normal -0.176 -0.88 0.44
outer loop
vertex 110.3 30.1 30.1
vertex 115.3 29.7 31.3
vertex 112.8 30.5 31.9
endloop
endfacet
facet normal -0.18 -0.868 0.462
outer loop
vertex 110.3 30.1 30.1
vertex 115.6 28.2 28.6
vertex 115.3 29.7 31.3
endloop
endfacet
facet normal 0.167 0.876 -0.453
outer loop
vertex 110.5 31.1 28.7
vertex 116.3 30.1 28.9
vertex 114.5 29.2 26.5
endloop
endfacet
facet normal 0.176 0.88 -0.44
outer loop
vertex 110.5 31.1 28.7
vertex 114.5 29.2 26.5
vertex 111.5 29.8 26.5
endloop
endfacet
facet normal 0.161 0.861 -0.483
outer loop
vertex 111.4 31.8 30.3
vertex 114.1 31.8 31.2
vertex 116.3 30.1 28.9
endloop
endfacet
facet normal 0.166 0.866 -0.472
outer loop
vertex 111.4 31.8 30.3
vertex 116.3 30.1 28.9
vertex 110.5 31.1 28.7
endloop
endfacet
facet normal -0.861 0.452 0.233
outer loop
vertex -95.5 71.8 30.1
vertex -94.5 73.6 30.3
vertex -95.3 72.9 28.7
endloop
endfacet
facet normal -0.211 0.653 0.728
outer loop
vertex -93 72.3 31.9
vertex -91.7 73.5 31.2
vertex -94.5 73.6 30.3
endloop
endfacet
facet normal -0.598 0.248 0.762
outer loop
vertex -93 72.3 31.9
vertex -94.5 73.6 30.3
vertex -95.5 71.8 30.1
endloop
endfacet
facet normal 0.796 0.473 0.377
outer loop
vertex -90.5 71.4 31.3
vertex -89.6 71.8 28.9
vertex -91.7 73.5 31.2
endloop
endfacet
facet normal 0.301 0.216 0.929
outer loop
vertex -90.5 71.4 31.3
vertex -91.7 73.5 31.2
vertex -93 72.3 31.9
endloop
endfacet
facet normal 0.833 -0.181 -0.523
outer loop
vertex -90.2 69.9 28.6
vertex -91.3 70.9 26.5
vertex -89.6 71.8 28.9
endloop
endfacet
facet normal 0.901 -0.329 0.283
outer loop
vertex -90.2 69.9 28.6
vertex -89.6 71.8 28.9
vertex -90.5 71.4 31.3
endloop
endfacet
facet normal 0.533 -0.621 -0.575
outer loop
vertex -92.5 69.5 26.9
vertex -91.3 70.9 26.5
vertex -90.2 69.9 28.6
endloop
endfacet
facet normal -0.047 -0.237 -0.97
outer loop
vertex -92.5 69.5 26.9
vertex -94.3 71.5 26.5
vertex -91.3 70.9 26.5
endloop
endfacet
facet normal -0.454 -0.549 -0.702
outer loop
vertex -95.1 70.5 27.8
vertex -94.3 71.5 26.5
vertex -92.5 69.5 26.9
endloop
endfacet
facet normal -0.934 -0.205 -0.294
outer loop
vertex -95.5 71.8 30.1
vertex -95.3 72.9 28.7
vertex -94.3 71.5 26.5
endloop
endfacet
facet normal -0.898 0.297 -0.324
outer loop
vertex -95.5 71.8 30.1
vertex -94.3 71.5 26.5
vertex -95.1 70.5 27.8
endloop
endfacet
facet normal -0.184 -0.872 0.454
outer loop
vertex -95.5 71.8 30.1
vertex -92.5 69.5 26.9
vertex -90.2 69.9 28.6
endloop
endfacet
facet normal -0.175 -0.87 0.461
outer loop
vertex -95.5 71.8 30.1
vertex -95.1 70.5 27.8
vertex -92.5 69.5 26.9
endloop
endfacet
facet normal -0.187 -0.849 0.495
outer loop
vertex -95.5 71.8 30.1
vertex -90.5 71.4 31.3
vertex -93 72.3 31.9
endloop
endfacet
facet normal -0.18 -0.868 0.462
outer loop
vertex -95.5 71.8 30.1
vertex -90.2 69.9 28.6
vertex -90.5 71.4 31.3
endloop
endfacet
facet normal 0.184 0.87 -0.457
outer loop
vertex -95.3 72.9 28.7
vertex -89.6 71.8 28.9
vertex -91.3 70.9 26.5
endloop
endfacet
facet normal 0.173 0.865 -0.472
outer loop
vertex -95.3 72.9 28.7
vertex -91.3 70.9 26.5
vertex -94.3 71.5 26.5
endloop
endfacet
facet normal 0.182 0.863 -0.471
outer loop
vertex -94.5 73.6 30.3
vertex -91.7 73.5 31.2
vertex -89.6 71.8 28.9
endloop
endfacet
facet normal 0.183 0.864 -0.469
outer loop
vertex -94.5 73.6 30.3
vertex -89.6 71.8 28.9
vertex -95.3 72.9 28.7
endloop
endfacet
facet normal -0.852 0.476 0.218
outer loop
vertex 73.8 -9.1 -57.7
vertex 74.8 -7.4 -57.5
vertex 74 -8.1 -59.1
endloop
endfacet
facet normal -0.211 0.653 0.728
outer loop
vertex 76.3 -8.7 -55.9
vertex 77.6 -7.5 -56.6
vertex 74.8 -7.4 -57.5
endloop
endfacet
facet normal -0.591 0.258 0.764
outer loop
vertex 76.3 -8.7 -55.9
vertex 74.8 -7.4 -57.5
vertex 73.8 -9.1 -57.7
endloop
endfacet
facet normal 0.795 0.477 0.374
outer loop
vertex 78.8 -9.5 -56.6
vertex 79.7 -9.2 -58.9
vertex 77.6 -7.5 -56.6
endloop
endfacet
facet normal 0.321 0.193 0.927
outer loop
vertex 78.8 -9.5 -56.6
vertex 77.6 -7.5 -56.6
vertex 76.3 -8.7 -55.9
endloop
endfacet
facet normal 0.833 -0.191 -0.519
outer loop
vertex 79.1 -11 -59.2
vertex 78 -10.1 -61.3
vertex 79.7 -9.2 -58.9
endloop
endfacet
facet normal 0.888 -0.346 0.302
outer loop
vertex 79.1 -11 -59.2
vertex 79.7 -9.2 -58.9
vertex 78.8 -9.5 -56.6
endloop
endfacet
facet normal 0.547 -0.627 -0.555
outer loop
vertex 76.8 -11.5 -60.9
vertex 78 -10.1 -61.3
vertex 79.1 -11 -59.2
endloop
endfacet
facet normal -0.047 -0.237 -0.97
outer loop
vertex 76.8 -11.5 -60.9
vertex 75 -9.5 -61.3
vertex 78 -10.1 -61.3
endloop
endfacet
facet normal -0.454 -0.549 -0.702
outer loop
vertex 74.2 -10.5 -60
vertex 75 -9.5 -61.3
vertex 76.8 -11.5 -60.9
endloop
endfacet
facet normal -0.933 -0.215 -0.287
outer loop
vertex 73.8 -9.1 -57.7
vertex 74 -8.1 -59.1
vertex 75 -9.5 -61.3
endloop
endfacet
facet normal -0.898 0.288 -0.331
outer loop
vertex 73.8 -9.1 -57.7
vertex 75 -9.5 -61.3
vertex 74.2 -10.5 -60
endloop
endfacet
facet normal -0.171 -0.858 0.484
outer loop
vertex 73.8 -9.1 -57.7
vertex 76.8 -11.5 -60.9
vertex 79.1 -11 -59.2
endloop
endfacet
facet normal -0.158 -0.855 0.493
outer loop
vertex 73.8 -9.1 -57.7
vertex 74.2 -10.5 -60
vertex 76.8 -11.5 -60.9
endloop
endfacet
facet normal -0.165 -0.889 0.427
outer loop
vertex 73.8 -9.1 -57.7
vertex 78.8 -9.5 -56.6
vertex 76.3 -8.7 -55.9
endloop
endfacet
facet normal -0.174 -0.862 0.477
outer loop
vertex 73.8 -9.1 -57.7
vertex 79.1 -11 -59.2
vertex 78.8 -9.5 -56.6
endloop
endfacet
facet normal 0.184 0.87 -0.457
outer loop
vertex 74 -8.1 -59.1
vertex 79.7 -9.2 -58.9
vertex 78 -10.1 -61.3
endloop
endfacet
facet normal 0.173 0.865 -0.472
outer loop
vertex 74 -8.1 -59.1
vertex 78 -10.1 -61.3
vertex 75 -9.5 -61.3
endloop
endfacet
facet normal 0.182 0.863 -0.471
outer loop
vertex 74.8 -7.4 -57.5
vertex 77.6 -7.5 -56.6
vertex 79.7 -9.2 -58.9
endloop
endfacet
facet normal 0.183 0.864 -0.469
outer loop
vertex 74.8 -7.4 -57.5
vertex 79.7 -9.2 -58.9
vertex 74 -8.1 -59.1
endloop
endfacet
facet normal -0.852 0.476 0.218
outer loop
vertex -77.1 21.5 -57.7
vertex -76.1 23.2 -57.5
vertex -76.9 22.5 -59.1
endloop
endfacet
facet normal -0.22 0.646 0.731
outer loop
vertex -74.6 21.9 -55.9
vertex -73.4 23.1 -56.6
vertex -76.1 23.2 -57.5
endloop
endfacet
facet normal -0.591 0.258 0.764
outer loop
vertex -74.6 21.9 -55.9
vertex -76.1 23.2 -57.5
vertex -77.1 21.5 -57.7
endloop
endfacet
facet normal 0.783 0.485 0.391
outer loop
vertex -72.1 21 -56.6
vertex -71.2 21.4 -58.9
vertex -73.4 23.1 -56.6
endloop
endfacet
facet normal 0.332 0.205 0.921
outer loop
vertex -72.1 21 -56.6
vertex -73.4 23.1 -56.6
vertex -74.6 21.9 -55.9
endloop
endfacet
facet normal 0.832 -0.24 -0.499
outer loop
vertex -71.9 19.6 -59.2
vertex -72.9 20.5 -61.3
vertex -71.2 21.4 -58.9
endloop
endfacet
facet normal 0.879 -0.388 0.277
outer loop
vertex -71.9 19.6 -59.2
vertex -71.2 21.4 -58.9
vertex -72.1 21 -56.6
endloop
endfacet
facet normal 0.537 -0.652 -0.535
outer loop
vertex -74.2 19.1 -60.9
vertex -72.9 20.5 -61.3
vertex -71.9 19.6 -59.2
endloop
endfacet
facet normal -0.046 -0.235 -0.971
outer loop
vertex -74.2 19.1 -60.9
vertex -76 21.1 -61.3
vertex -72.9 20.5 -61.3
endloop
endfacet
facet normal -0.47 -0.559 -0.683
outer loop
vertex -76.7 20.1 -60
vertex -76 21.1 -61.3
vertex -74.2 19.1 -60.9
endloop
endfacet
facet normal -0.945 -0.186 -0.268
outer loop
vertex -77.1 21.5 -57.7
vertex -76.9 22.5 -59.1
vertex -76 21.1 -61.3
endloop
endfacet
facet normal -0.92 0.243 -0.308
outer loop
vertex -77.1 21.5 -57.7
vertex -76 21.1 -61.3
vertex -76.7 20.1 -60
endloop
endfacet
facet normal -0.173 -0.857 0.486
outer loop
vertex -77.1 21.5 -57.7
vertex -74.2 19.1 -60.9
vertex -71.9 19.6 -59.2
endloop
endfacet
facet normal -0.165 -0.855 0.492
outer loop
vertex -77.1 21.5 -57.7
vertex -76.7 20.1 -60
vertex -74.2 19.1 -60.9
endloop
endfacet
facet normal -0.187 -0.872 0.453
outer loop
vertex -77.1 21.5 -57.7
vertex -72.1 21 -56.6
vertex -74.6 21.9 -55.9
endloop
endfacet
facet normal -0.187 -0.871 0.455
outer loop
vertex -77.1 21.5 -57.7
vertex -71.9 19.6 -59.2
vertex -72.1 21 -56.6
endloop
endfacet
facet normal 0.184 0.87 -0.457
outer loop
vertex -76.9 22.5 -59.1
vertex -71.2 21.4 -58.9
vertex -72.9 20.5 -61.3
endloop
endfacet
facet normal 0.167 0.861 -0.48
outer loop
vertex -76.9 22.5 -59.1
vertex -72.9 20.5 -61.3
vertex -76 21.1 -61.3
endloop
endfacet
facet normal 0.186 0.867 -0.463
outer loop
vertex -76.1 23.2 -57.5
vertex -73.4 23.1 -56.6
vertex -71.2 21.4 -58.9
endloop
endfacet
facet normal 0.183 0.864 -0.469
outer loop
vertex -76.1 23.2 -57.5
vertex -71.2 21.4 -58.9
vertex -76.9 22.5 -59.1
endloop
endfacet
facet normal -0.829 0.51 0.229
outer loop
vertex 35.1 46.8 32.8
vertex 36.2 48.5 33
vertex 35.3 47.8 31.3
endloop
endfacet
facet normal -0.217 0.656 0.723
outer loop
vertex 37.6 47.2 34.6
vertex 38.9 48.4 33.9
vertex 36.2 48.5 33
endloop
endfacet
facet normal -0.589 0.293 0.753
outer loop
vertex 37.6 47.2 34.6
vertex 36.2 48.5 33
vertex 35.1 46.8 32.8
endloop
endfacet
facet normal 0.793 0.453 0.406
outer loop
vertex 40.1 46.3 33.9
vertex 41.1 46.7 31.5
vertex 38.9 48.4 33.9
endloop
endfacet
facet normal 0.327 0.187 0.927
outer loop
vertex 40.1 46.3 33.9
vertex 38.9 48.4 33.9
vertex 37.6 47.2 34.6
endloop
endfacet
facet normal 0.808 -0.223 -0.545
outer loop
vertex 40.4 44.9 31.2
vertex 39.3 45.8 29.2
vertex 41.1 46.7 31.5
endloop
endfacet
facet normal 0.872 -0.389 0.298
outer loop
vertex 40.4 44.9 31.2
vertex 41.1 46.7 31.5
vertex 40.1 46.3 33.9
endloop
endfacet
facet normal 0.556 -0.6 -0.576
outer loop
vertex 38.1 44.4 29.5
vertex 39.3 45.8 29.2
vertex 40.4 44.9 31.2
endloop
endfacet
facet normal -0.036 -0.18 -0.983
outer loop
vertex 38.1 44.4 29.5
vertex 36.3 46.4 29.2
vertex 39.3 45.8 29.2
endloop
endfacet
facet normal -0.49 -0.543 -0.682
outer loop
vertex 35.6 45.4 30.5
vertex 36.3 46.4 29.2
vertex 38.1 44.4 29.5
endloop
endfacet
facet normal -0.929 -0.239 -0.283
outer loop
vertex 35.1 46.8 32.8
vertex 35.3 47.8 31.3
vertex 36.3 46.4 29.2
endloop
endfacet
facet normal -0.919 0.214 -0.33
outer loop
vertex 35.1 46.8 32.8
vertex 36.3 46.4 29.2
vertex 35.6 45.4 30.5
endloop
endfacet
facet normal -0.136 -0.886 0.444
outer loop
vertex 40.1 46.3 33.9
vertex 38.1 44.4 29.5
vertex 40.4 44.9 31.2
endloop
endfacet
facet normal -0.184 -0.869 0.459
outer loop
vertex 37.6 47.2 34.6
vertex 38.1 44.4 29.5
vertex 40.1 46.3 33.9
endloop
endfacet
facet normal -0.147 -0.859 0.491
outer loop
vertex 35.1 46.8 32.8
vertex 35.6 45.4 30.5
vertex 38.1 44.4 29.5
endloop
endfacet
facet normal -0.191 -0.868 0.458
outer loop
vertex 35.1 46.8 32.8
vertex 38.1 44.4 29.5
vertex 37.6 47.2 34.6
endloop
endfacet
facet normal 0.162 0.869 -0.467
outer loop
vertex 38.9 48.4 33.9
vertex 41.1 46.7 31.5
vertex 39.3 45.8 29.2
endloop
endfacet
facet normal 0.174 0.868 -0.465
outer loop
vertex 38.9 48.4 33.9
vertex 39.3 45.8 29.2
vertex 36.3 46.4 29.2
endloop
endfacet
facet normal 0.217 0.857 -0.468
outer loop
vertex 36.2 48.5 33
vertex 36.3 46.4 29.2
vertex 35.3 47.8 31.3
endloop
endfacet
facet normal 0.189 0.862 -0.471
outer loop
vertex 36.2 48.5 33
vertex 38.9 48.4 33.9
vertex 36.3 46.4 29.2
endloop
endfacet
facet normal -0.854 0.478 0.205
outer loop
vertex -19.7 57.9 32.8
vertex -18.7 59.6 33
vertex -19.5 58.9 31.3
endloop
endfacet
facet normal -0.22 0.646 0.731
outer loop
vertex -17.2 58.3 34.6
vertex -16 59.5 33.9
vertex -18.7 59.6 33
endloop
endfacet
facet normal -0.591 0.258 0.764
outer loop
vertex -17.2 58.3 34.6
vertex -18.7 59.6 33
vertex -19.7 57.9 32.8
endloop
endfacet
facet normal 0.777 0.505 0.376
outer loop
vertex -14.7 57.5 33.9
vertex -13.8 57.9 31.5
vertex -16 59.5 33.9
endloop
endfacet
facet normal 0.326 0.212 0.921
outer loop
vertex -14.7 57.5 33.9
vertex -16 59.5 33.9
vertex -17.2 58.3 34.6
endloop
endfacet
facet normal 0.808 -0.211 -0.55
outer loop
vertex -14.5 56 31.2
vertex -15.6 57 29.2
vertex -13.8 57.9 31.5
endloop
endfacet
facet normal 0.888 -0.37 0.271
outer loop
vertex -14.5 56 31.2
vertex -13.8 57.9 31.5
vertex -14.7 57.5 33.9
endloop
endfacet
facet normal 0.543 -0.593 -0.595
outer loop
vertex -16.8 55.6 29.5
vertex -15.6 57 29.2
vertex -14.5 56 31.2
endloop
endfacet
facet normal -0.036 -0.18 -0.983
outer loop
vertex -16.8 55.6 29.5
vertex -18.6 57.6 29.2
vertex -15.6 57 29.2
endloop
endfacet
facet normal -0.49 -0.543 -0.682
outer loop
vertex -19.3 56.6 30.5
vertex -18.6 57.6 29.2
vertex -16.8 55.6 29.5
endloop
endfacet
facet normal -0.939 -0.216 -0.269
outer loop
vertex -19.7 57.9 32.8
vertex -19.5 58.9 31.3
vertex -18.6 57.6 29.2
endloop
endfacet
facet normal -0.92 0.251 -0.302
outer loop
vertex -19.7 57.9 32.8
vertex -18.6 57.6 29.2
vertex -19.3 56.6 30.5
endloop
endfacet
facet normal -0.194 -0.864 0.465
outer loop
vertex -14.7 57.5 33.9
vertex -16.8 55.6 29.5
vertex -14.5 56 31.2
endloop
endfacet
facet normal -0.154 -0.878 0.453
outer loop
vertex -17.2 58.3 34.6
vertex -16.8 55.6 29.5
vertex -14.7 57.5 33.9
endloop
endfacet
facet normal -0.163 -0.871 0.464
outer loop
vertex -19.7 57.9 32.8
vertex -19.3 56.6 30.5
vertex -16.8 55.6 29.5
endloop
endfacet
facet normal -0.183 -0.875 0.449
outer loop
vertex -19.7 57.9 32.8
vertex -16.8 55.6 29.5
vertex -17.2 58.3 34.6
endloop
endfacet
facet normal 0.142 0.879 -0.455
outer loop
vertex -16 59.5 33.9
vertex -13.8 57.9 31.5
vertex -15.6 57 29.2
endloop
endfacet
facet normal 0.175 0.875 -0.451
outer loop
vertex -16 59.5 33.9
vertex -15.6 57 29.2
vertex -18.6 57.6 29.2
endloop
endfacet
facet normal 0.2 0.869 -0.452
outer loop
vertex -18.7 59.6 33
vertex -18.6 57.6 29.2
vertex -19.5 58.9 31.3
endloop
endfacet
facet normal 0.184 0.872 -0.454
outer loop
vertex -18.7 59.6 33
vertex -16 59.5 33.9
vertex -18.6 57.6 29.2
endloop
endfacet
facet normal -0.852 0.476 0.218
outer loop
vertex 30.7 -0.4 -57.7
vertex 31.7 1.3 -57.5
vertex 30.9 0.6 -59.1
endloop
endfacet
facet normal -0.247 0.626 0.74
outer loop
vertex 33.2 0 -55.9
vertex 34.4 1.3 -56.6
vertex 31.7 1.3 -57.5
endloop
endfacet
facet normal -0.591 0.258 0.764
outer loop
vertex 33.2 0 -55.9
vertex 31.7 1.3 -57.5
vertex 30.7 -0.4 -57.7
endloop
endfacet
facet normal 0.783 0.485 0.391
outer loop
vertex 35.7 -0.8 -56.6
vertex 36.6 -0.4 -58.9
vertex 34.4 1.3 -56.6
endloop
endfacet
facet normal 0.323 0.2 0.925
outer loop
vertex 35.7 -0.8 -56.6
vertex 34.4 1.3 -56.6
vertex 33.2 0 -55.9
endloop
endfacet
facet normal 0.833 -0.227 -0.505
outer loop
vertex 35.9 -2.3 -59.2
vertex 34.9 -1.3 -61.3
vertex 36.6 -0.4 -58.9
endloop
endfacet
facet normal 0.885 -0.371 0.282
outer loop
vertex 35.9 -2.3 -59.2
vertex 36.6 -0.4 -58.9
vertex 35.7 -0.8 -56.6
endloop
endfacet
facet normal 0.524 -0.645 -0.557
outer loop
vertex 33.6 -2.7 -60.9
vertex 34.9 -1.3 -61.3
vertex 35.9 -2.3 -59.2
endloop
endfacet
facet normal -0.046 -0.235 -0.971
outer loop
vertex 33.6 -2.7 -60.9
vertex 31.8 -0.7 -61.3
vertex 34.9 -1.3 -61.3
endloop
endfacet
facet normal -0.47 -0.559 -0.683
outer loop
vertex 31.1 -1.7 -60
vertex 31.8 -0.7 -61.3
vertex 33.6 -2.7 -60.9
endloop
endfacet
facet normal -0.943 -0.192 -0.272
outer loop
vertex 30.7 -0.4 -57.7
vertex 30.9 0.6 -59.1
vertex 31.8 -0.7 -61.3
endloop
endfacet
facet normal -0.92 0.251 -0.302
outer loop
vertex 30.7 -0.4 -57.7
vertex 31.8 -0.7 -61.3
vertex 31.1 -1.7 -60
endloop
endfacet
facet normal -0.204 -0.855 0.477
outer loop
vertex 35.7 -0.8 -56.6
vertex 33.6 -2.7 -60.9
vertex 35.9 -2.3 -59.2
endloop
endfacet
facet normal -0.151 -0.875 0.46
outer loop
vertex 33.2 0 -55.9
vertex 33.6 -2.7 -60.9
vertex 35.7 -0.8 -56.6
endloop
endfacet
facet normal -0.182 -0.869 0.46
outer loop
vertex 30.7 -0.4 -57.7
vertex 31.1 -1.7 -60
vertex 33.6 -2.7 -60.9
endloop
endfacet
facet normal -0.188 -0.87 0.455
outer loop
vertex 30.7 -0.4 -57.7
vertex 33.6 -2.7 -60.9
vertex 33.2 0 -55.9
endloop
endfacet
facet normal 0.19 0.868 -0.46
outer loop
vertex 34.4 1.3 -56.6
vertex 36.6 -0.4 -58.9
vertex 34.9 -1.3 -61.3
endloop
endfacet
facet normal 0.168 0.87 -0.463
outer loop
vertex 34.4 1.3 -56.6
vertex 34.9 -1.3 -61.3
vertex 31.8 -0.7 -61.3
endloop
endfacet
facet normal 0.148 0.877 -0.458
outer loop
vertex 31.7 1.3 -57.5
vertex 31.8 -0.7 -61.3
vertex 30.9 0.6 -59.1
endloop
endfacet
facet normal 0.152 0.876 -0.457
outer loop
vertex 31.7 1.3 -57.5
vertex 34.4 1.3 -56.6
vertex 31.8 -0.7 -61.3
endloop
endfacet
facet normal -0.852 0.476 0.218
outer loop
vertex -34 12.7 -57.7
vertex -33 14.4 -57.5
vertex -33.8 13.7 -59.1
endloop
endfacet
facet normal -0.229 0.664 0.712
outer loop
vertex -31.5 13.2 -55.9
vertex -30.2 14.4 -56.6
vertex -33 14.4 -57.5
endloop
endfacet
facet normal -0.598 0.263 0.757
outer loop
vertex -31.5 13.2 -55.9
vertex -33 14.4 -57.5
vertex -34 12.7 -57.7
endloop
endfacet
facet normal 0.799 0.456 0.392
outer loop
vertex -29 12.3 -56.6
vertex -28.1 12.7 -58.9
vertex -30.2 14.4 -56.6
endloop
endfacet
facet normal 0.327 0.187 0.927
outer loop
vertex -29 12.3 -56.6
vertex -30.2 14.4 -56.6
vertex -31.5 13.2 -55.9
endloop
endfacet
facet normal 0.833 -0.181 -0.523
outer loop
vertex -28.7 10.8 -59.2
vertex -29.8 11.8 -61.3
vertex -28.1 12.7 -58.9
endloop
endfacet
facet normal 0.897 -0.33 0.294
outer loop
vertex -28.7 10.8 -59.2
vertex -28.1 12.7 -58.9
vertex -29 12.3 -56.6
endloop
endfacet
facet normal 0.512 -0.64 -0.573
outer loop
vertex -31.1 10.4 -60.9
vertex -29.8 11.8 -61.3
vertex -28.7 10.8 -59.2
endloop
endfacet
facet normal -0.046 -0.235 -0.971
outer loop
vertex -31.1 10.4 -60.9
vertex -32.9 12.4 -61.3
vertex -29.8 11.8 -61.3
endloop
endfacet
facet normal -0.47 -0.559 -0.683
outer loop
vertex -33.6 11.4 -60
vertex -32.9 12.4 -61.3
vertex -31.1 10.4 -60.9
endloop
endfacet
facet normal -0.943 -0.192 -0.272
outer loop
vertex -34 12.7 -57.7
vertex -33.8 13.7 -59.1
vertex -32.9 12.4 -61.3
endloop
endfacet
facet normal -0.92 0.251 -0.302
outer loop
vertex -34 12.7 -57.7
vertex -32.9 12.4 -61.3
vertex -33.6 11.4 -60
endloop
endfacet
facet normal -0.192 -0.859 0.474
outer loop
vertex -29 12.3 -56.6
vertex -31.1 10.4 -60.9
vertex -28.7 10.8 -59.2
endloop
endfacet
facet normal -0.18 -0.864 0.47
outer loop
vertex -31.5 13.2 -55.9
vertex -31.1 10.4 -60.9
vertex -29 12.3 -56.6
endloop
endfacet
facet normal -0.182 -0.869 0.46
outer loop
vertex -34 12.7 -57.7
vertex -33.6 11.4 -60
vertex -31.1 10.4 -60.9
endloop
endfacet
facet normal -0.166 -0.866 0.472
outer loop
vertex -34 12.7 -57.7
vertex -31.1 10.4 -60.9
vertex -31.5 13.2 -55.9
endloop
endfacet
facet normal 0.194 0.865 -0.462
outer loop
vertex -30.2 14.4 -56.6
vertex -28.1 12.7 -58.9
vertex -29.8 11.8 -61.3
endloop
endfacet
facet normal 0.168 0.869 -0.466
outer loop
vertex -30.2 14.4 -56.6
vertex -29.8 11.8 -61.3
vertex -32.9 12.4 -61.3
endloop
endfacet
facet normal 0.148 0.877 -0.458
outer loop
vertex -33 14.4 -57.5
vertex -32.9 12.4 -61.3
vertex -33.8 13.7 -59.1
endloop
endfacet
facet normal 0.147 0.877 -0.458
outer loop
vertex -33 14.4 -57.5
vertex -30.2 14.4 -56.6
vertex -32.9 12.4 -61.3
endloop
endfacet
facet normal -0.739 0.415 -0.53
outer loop
vertex 15.7 -20.7 -55.9
vertex 17.2 -20.2 -57.6
vertex 15.4 -22 -56.5
endloop
endfacet
facet normal -0.43 0.896 -0.116
outer loop
vertex 18 -19.7 -56.7
vertex 17.2 -20.2 -57.6
vertex 15.7 -20.7 -55.9
endloop
endfacet
facet normal 0.358 0.585 -0.728
outer loop
vertex 19.6 -20.3 -56.5
vertex 20.3 -21.6 -57.2
vertex 17.2 -20.2 -57.6
endloop
endfacet
facet normal 0.333 0.667 -0.667
outer loop
vertex 19.6 -20.3 -56.5
vertex 17.2 -20.2 -57.6
vertex 18 -19.7 -56.7
endloop
endfacet
facet normal 0.855 0.51 -0.092
outer loop
vertex 20.5 -21.7 -55.9
vertex 20.3 -21.6 -57.2
vertex 19.6 -20.3 -56.5
endloop
endfacet
facet normal 0.925 -0.356 -0.134
outer loop
vertex 19.8 -23.8 -54.8
vertex 19.4 -24.5 -55.7
vertex 20.3 -21.6 -57.2
endloop
endfacet
facet normal 0.905 -0.39 -0.169
outer loop
vertex 19.8 -23.8 -54.8
vertex 20.3 -21.6 -57.2
vertex 20.5 -21.7 -55.9
endloop
endfacet
facet normal -0.083 -0.986 0.145
outer loop
vertex 17.1 -24.1 -54.3
vertex 16.2 -24.2 -55.5
vertex 19.4 -24.5 -55.7
endloop
endfacet
facet normal 0.192 -0.814 0.548
outer loop
vertex 17.1 -24.1 -54.3
vertex 19.4 -24.5 -55.7
vertex 19.8 -23.8 -54.8
endloop
endfacet
facet normal -0.943 -0.331 0.025
outer loop
vertex 15.8 -23 -54.7
vertex 15.4 -22 -56.5
vertex 16.2 -24.2 -55.5
endloop
endfacet
facet normal -0.638 -0.563 0.525
outer loop
vertex 15.8 -23 -54.7
vertex 16.2 -24.2 -55.5
vertex 17.1 -24.1 -54.3
endloop
endfacet
facet normal -0.959 0.098 0.267
outer loop
vertex 15.7 -20.7 -55.9
vertex 15.4 -22 -56.5
vertex 15.8 -23 -54.7
endloop
endfacet
facet normal 0.113 0.455 0.883
outer loop
vertex 15.8 -23 -54.7
vertex 17.1 -24.1 -54.3
vertex 19.8 -23.8 -54.8
endloop
endfacet
facet normal 0.091 0.438 0.894
outer loop
vertex 15.7 -20.7 -55.9
vertex 19.8 -23.8 -54.8
vertex 20.5 -21.7 -55.9
endloop
endfacet
facet normal 0.115 0.463 0.879
outer loop
vertex 15.7 -20.7 -55.9
vertex 15.8 -23 -54.7
vertex 19.8 -23.8 -54.8
endloop
endfacet
facet normal 0.043 0.417 0.908
outer loop
vertex 18 -19.7 -56.7
vertex 20.5 -21.7 -55.9
vertex 19.6 -20.3 -56.5
endloop
endfacet
facet normal 0.099 0.473 0.875
outer loop
vertex 15.7 -20.7 -55.9
vertex 20.5 -21.7 -55.9
vertex 18 -19.7 -56.7
endloop
endfacet
facet normal -0.092 -0.435 -0.896
outer loop
vertex 15.4 -22 -56.5
vertex 20.3 -21.6 -57.2
vertex 19.4 -24.5 -55.7
endloop
endfacet
facet normal -0.097 -0.441 -0.892
outer loop
vertex 15.4 -22 -56.5
vertex 19.4 -24.5 -55.7
vertex 16.2 -24.2 -55.5
endloop
endfacet
facet normal -0.09 -0.452 -0.887
outer loop
vertex 17.2 -20.2 -57.6
vertex 20.3 -21.6 -57.2
vertex 15.4 -22 -56.5
endloop
endfacet
facet normal -0.765 0.431 -0.478
outer loop
vertex -27.4 -12 -55.9
vertex -26 -11.4 -57.6
vertex -27.7 -13.2 -56.5
endloop
endfacet
facet normal -0.401 0.916 -0.007
outer loop
vertex -25.1 -11 -56.7
vertex -26 -11.4 -57.6
vertex -27.4 -12 -55.9
endloop
endfacet
facet normal 0.362 0.598 -0.715
outer loop
vertex -23.5 -11.6 -56.5
vertex -22.9 -12.8 -57.2
vertex -26 -11.4 -57.6
endloop
endfacet
facet normal 0.338 0.687 -0.643
outer loop
vertex -23.5 -11.6 -56.5
vertex -26 -11.4 -57.6
vertex -25.1 -11 -56.7
endloop
endfacet
facet normal 0.858 0.5 -0.121
outer loop
vertex -22.6 -13 -55.9
vertex -22.9 -12.8 -57.2
vertex -23.5 -11.6 -56.5
endloop
endfacet
facet normal 0.93 -0.335 -0.152
outer loop
vertex -23.3 -15 -54.8
vertex -23.7 -15.7 -55.7
vertex -22.9 -12.8 -57.2
endloop
endfacet
facet normal 0.855 -0.445 -0.266
outer loop
vertex -23.3 -15 -54.8
vertex -22.9 -12.8 -57.2
vertex -22.6 -13 -55.9
endloop
endfacet
facet normal -0.083 -0.986 0.145
outer loop
vertex -26 -15.3 -54.3
vertex -26.9 -15.4 -55.5
vertex -23.7 -15.7 -55.7
endloop
endfacet
facet normal 0.192 -0.814 0.548
outer loop
vertex -26 -15.3 -54.3
vertex -23.7 -15.7 -55.7
vertex -23.3 -15 -54.8
endloop
endfacet
facet normal -0.94 -0.342 0
outer loop
vertex -27.3 -14.3 -54.7
vertex -27.7 -13.2 -56.5
vertex -26.9 -15.4 -55.5
endloop
endfacet
facet normal -0.617 -0.597 0.513
outer loop
vertex -27.3 -14.3 -54.7
vertex -26.9 -15.4 -55.5
vertex -26 -15.3 -54.3
endloop
endfacet
facet normal -0.956 0.102 0.275
outer loop
vertex -27.4 -12 -55.9
vertex -27.7 -13.2 -56.5
vertex -27.3 -14.3 -54.7
endloop
endfacet
facet normal 0.107 0.486 0.868
outer loop
vertex -27.3 -14.3 -54.7
vertex -26 -15.3 -54.3
vertex -23.3 -15 -54.8
endloop
endfacet
facet normal 0.095 0.454 0.886
outer loop
vertex -27.4 -12 -55.9
vertex -23.3 -15 -54.8
vertex -22.6 -13 -55.9
endloop
endfacet
facet normal 0.103 0.464 0.88
outer loop
vertex -27.4 -12 -55.9
vertex -27.3 -14.3 -54.7
vertex -23.3 -15 -54.8
endloop
endfacet
facet normal 0.043 0.417 0.908
outer loop
vertex -25.1 -11 -56.7
vertex -22.6 -13 -55.9
vertex -23.5 -11.6 -56.5
endloop
endfacet
facet normal 0.099 0.473 0.875
outer loop
vertex -27.4 -12 -55.9
vertex -22.6 -13 -55.9
vertex -25.1 -11 -56.7
endloop
endfacet
facet normal -0.094 -0.437 -0.895
outer loop
vertex -27.7 -13.2 -56.5
vertex -22.9 -12.8 -57.2
vertex -23.7 -15.7 -55.7
endloop
endfacet
facet normal -0.097 -0.441 -0.892
outer loop
vertex -27.7 -13.2 -56.5
vertex -23.7 -15.7 -55.7
vertex -26.9 -15.4 -55.5
endloop
endfacet
facet normal -0.091 -0.455 -0.886
outer loop
vertex -26 -11.4 -57.6
vertex -22.9 -12.8 -57.2
vertex -27.7 -13.2 -56.5
endloop
endfacet
facet normal -0.749 0.453 -0.483
outer loop
vertex 4 -18.3 -55.9
vertex 5.4 -17.8 -57.6
vertex 3.6 -19.6 -56.5
endloop
endfacet
facet normal -0.442 0.891 -0.102
outer loop
vertex 6.2 -17.3 -56.7
vertex 5.4 -17.8 -57.6
vertex 4 -18.3 -55.9
endloop
endfacet
facet normal 0.351 0.564 -0.747
outer loop
vertex 7.9 -17.9 -56.5
vertex 8.5 -19.2 -57.2
vertex 5.4 -17.8 -57.6
endloop
endfacet
facet normal 0.318 0.68 -0.66
outer loop
vertex 7.9 -17.9 -56.5
vertex 5.4 -17.8 -57.6
vertex 6.2 -17.3 -56.7
endloop
endfacet
facet normal 0.882 0.461 -0.1
outer loop
vertex 8.7 -19.3 -55.9
vertex 8.5 -19.2 -57.2
vertex 7.9 -17.9 -56.5
endloop
endfacet
facet normal 0.93 -0.335 -0.152
outer loop
vertex 8.1 -21.4 -54.8
vertex 7.7 -22.1 -55.7
vertex 8.5 -19.2 -57.2
endloop
endfacet
facet normal 0.921 -0.351 -0.169
outer loop
vertex 8.1 -21.4 -54.8
vertex 8.5 -19.2 -57.2
vertex 8.7 -19.3 -55.9
endloop
endfacet
facet normal -0.083 -0.986 0.145
outer loop
vertex 5.4 -21.7 -54.3
vertex 4.5 -21.8 -55.5
vertex 7.7 -22.1 -55.7
endloop
endfacet
facet normal 0.192 -0.814 0.548
outer loop
vertex 5.4 -21.7 -54.3
vertex 7.7 -22.1 -55.7
vertex 8.1 -21.4 -54.8
endloop
endfacet
facet normal -0.925 -0.381 -0.006
outer loop
vertex 4 -20.6 -54.7
vertex 3.6 -19.6 -56.5
vertex 4.5 -21.8 -55.5
endloop
endfacet
facet normal -0.616 -0.598 0.512
outer loop
vertex 4 -20.6 -54.7
vertex 4.5 -21.8 -55.5
vertex 5.4 -21.7 -54.3
endloop
endfacet
facet normal -0.943 0.154 0.295
outer loop
vertex 4 -18.3 -55.9
vertex 3.6 -19.6 -56.5
vertex 4 -20.6 -54.7
endloop
endfacet
facet normal 0.112 0.462 0.88
outer loop
vertex 4 -20.6 -54.7
vertex 5.4 -21.7 -54.3
vertex 8.1 -21.4 -54.8
endloop
endfacet
facet normal 0.094 0.441 0.893
outer loop
vertex 4 -18.3 -55.9
vertex 8.1 -21.4 -54.8
vertex 8.7 -19.3 -55.9
endloop
endfacet
facet normal 0.111 0.46 0.881
outer loop
vertex 4 -18.3 -55.9
vertex 4 -20.6 -54.7
vertex 8.1 -21.4 -54.8
endloop
endfacet
facet normal 0.079 0.51 0.856
outer loop
vertex 4 -18.3 -55.9
vertex 7.9 -17.9 -56.5
vertex 6.2 -17.3 -56.7
endloop
endfacet
facet normal 0.093 0.437 0.895
outer loop
vertex 4 -18.3 -55.9
vertex 8.7 -19.3 -55.9
vertex 7.9 -17.9 -56.5
endloop
endfacet
facet normal -0.092 -0.437 -0.895
outer loop
vertex 3.6 -19.6 -56.5
vertex 8.5 -19.2 -57.2
vertex 7.7 -22.1 -55.7
endloop
endfacet
facet normal -0.097 -0.445 -0.89
outer loop
vertex 3.6 -19.6 -56.5
vertex 7.7 -22.1 -55.7
vertex 4.5 -21.8 -55.5
endloop
endfacet
facet normal -0.09 -0.452 -0.887
outer loop
vertex 5.4 -17.8 -57.6
vertex 8.5 -19.2 -57.2
vertex 3.6 -19.6 -56.5
endloop
endfacet
facet normal -0.754 0.477 -0.452
outer loop
vertex -15.6 -14.4 -55.9
vertex -14.2 -13.8 -57.6
vertex -16 -15.6 -56.5
endloop
endfacet
facet normal -0.467 0.881 -0.074
outer loop
vertex -13.4 -13.3 -56.7
vertex -14.2 -13.8 -57.6
vertex -15.6 -14.4 -55.9
endloop
endfacet
facet normal 0.351 0.564 -0.747
outer loop
vertex -11.7 -13.9 -56.5
vertex -11.1 -15.2 -57.2
vertex -14.2 -13.8 -57.6
endloop
endfacet
facet normal 0.318 0.68 -0.66
outer loop
vertex -11.7 -13.9 -56.5
vertex -14.2 -13.8 -57.6
vertex -13.4 -13.3 -56.7
endloop
endfacet
facet normal 0.882 0.461 -0.1
outer loop
vertex -10.9 -15.3 -55.9
vertex -11.1 -15.2 -57.2
vertex -11.7 -13.9 -56.5
endloop
endfacet
facet normal 0.93 -0.335 -0.152
outer loop
vertex -11.5 -17.4 -54.8
vertex -11.9 -18.1 -55.7
vertex -11.1 -15.2 -57.2
endloop
endfacet
facet normal 0.921 -0.351 -0.169
outer loop
vertex -11.5 -17.4 -54.8
vertex -11.1 -15.2 -57.2
vertex -10.9 -15.3 -55.9
endloop
endfacet
facet normal -0.083 -0.986 0.145
outer loop
vertex -14.2 -17.7 -54.3
vertex -15.1 -17.8 -55.5
vertex -11.9 -18.1 -55.7
endloop
endfacet
facet normal 0.192 -0.814 0.548
outer loop
vertex -14.2 -17.7 -54.3
vertex -11.9 -18.1 -55.7
vertex -11.5 -17.4 -54.8
endloop
endfacet
facet normal -0.919 -0.392 -0.035
outer loop
vertex -15.6 -16.7 -54.7
vertex -16 -15.6 -56.5
vertex -15.1 -17.8 -55.5
endloop
endfacet
facet normal -0.594 -0.632 0.498
outer loop
vertex -15.6 -16.7 -54.7
vertex -15.1 -17.8 -55.5
vertex -14.2 -17.7 -54.3
endloop
endfacet
facet normal -0.938 0.16 0.306
outer loop
vertex -15.6 -14.4 -55.9
vertex -16 -15.6 -56.5
vertex -15.6 -16.7 -54.7
endloop
endfacet
facet normal 0.105 0.493 0.864
outer loop
vertex -15.6 -16.7 -54.7
vertex -14.2 -17.7 -54.3
vertex -11.5 -17.4 -54.8
endloop
endfacet
facet normal 0.085 0.443 0.892
outer loop
vertex -15.6 -14.4 -55.9
vertex -11.5 -17.4 -54.8
vertex -10.9 -15.3 -55.9
endloop
endfacet
facet normal 0.1 0.46 0.882
outer loop
vertex -15.6 -14.4 -55.9
vertex -15.6 -16.7 -54.7
vertex -11.5 -17.4 -54.8
endloop
endfacet
facet normal 0.038 0.412 0.91
outer loop
vertex -13.4 -13.3 -56.7
vertex -10.9 -15.3 -55.9
vertex -11.7 -13.9 -56.5
endloop
endfacet
facet normal 0.089 0.464 0.882
outer loop
vertex -15.6 -14.4 -55.9
vertex -10.9 -15.3 -55.9
vertex -13.4 -13.3 -56.7
endloop
endfacet
facet normal -0.092 -0.437 -0.895
outer loop
vertex -16 -15.6 -56.5
vertex -11.1 -15.2 -57.2
vertex -11.9 -18.1 -55.7
endloop
endfacet
facet normal -0.097 -0.445 -0.89
outer loop
vertex -16 -15.6 -56.5
vertex -11.9 -18.1 -55.7
vertex -15.1 -17.8 -55.5
endloop
endfacet
facet normal -0.09 -0.452 -0.887
outer loop
vertex -14.2 -13.8 -57.6
vertex -11.1 -15.2 -57.2
vertex -16 -15.6 -56.5
endloop
endfacet
endsolid Fieldhouse
```

</details>

## Try game day

[Open Fieldhouse](https://dyungtum.github.io/fieldhouse-intramurals/) to browse published tournament schedules and scores. Open the [Hoops Classic event page](https://dyungtum.github.io/fieldhouse-intramurals/?event=demo-hoops-classic) for the schedule, results, teams and tickets, or [River City Invitational](https://dyungtum.github.io/fieldhouse-intramurals/?event=demo-river-city) to register a team. Neither requires sign-in. Signed-out visitors in the same browser profile share one local demo wallet and team list. Use fictional details only.

Choose **Sign in** and select a demo account for scoring, staff tools or player stats. Select **Campus leagues** for players and referees, or open **Use a username and password** to enter credentials.

| Username | Password | Access |
| --- | --- | --- |
| `scorekeeper` | `scorekeeper1` | Record and correct shots, assists and rebounds, adjust scores, record forfeits, finish or reopen games, and check tickets |
| `guest` | `guest1` | Follow scores, the box score, and play-by-play for the demo tournament |
| `parent` | `parent1` | Follow the demo tournament and see Alex Ellis’s detailed history by game |
| `organizer` | `organizer1` | Manage tournaments and intramural leagues, rosters, schedules, tickets, and scores |
| `morgan` | `morgan1` | Register or join a campus team as Morgan Player |
| `sam` | `sam1` | Register or join a campus team as Sam Rivera |
| `official` | `official1` | Pick up campus games and record check-ins and results for your assignments as Casey Referee |

**Team stats** compares shooting, rebounds and assists from recorded plays. Anyone can view team totals. For upcoming pool games, the summary shows the current standings.

**Scorekeeper** stands beside the game on a computer and is the first tab, **Score**, on a phone or tablet. It keeps the last selected shooter for each team as you switch sides. The player menu always includes an unassigned shooter. Jersey shortcuts appear when both rosters have one to six uniquely numbered players with one- or two-digit numbers and screen height allows.

**Player history** opens from a parent’s Home or the account menu and shows one game at a time. Select a game from the sidebar or tap **Games** on a phone. In Shooting, each filled circle is a make and each hollow circle is a miss.

**Game flow** plots each change to the team score in recording order. Choose **Lead** to see the margin above zero for the home team or below zero for the away team. Point to the chart, tap it, or focus it and use the arrow keys to review the score after a play. The chart starts at the opening score and excludes voided plays. The horizontal axis counts scoring changes, so the spacing does not represent elapsed time.

Open two tabs in the same browser and choose different demo accounts to see scoring updates across views. Each tab keeps its own sign-in. In campus recreation, Morgan can invite Sam to fill the sixth spot on Net Results. Sam completes the waiver and rules quiz, then Casey can open the match in My games to check in players and post the result. Game records and edits are shared within that browser. The demo uses fictional accounts and rosters. The role checks illustrate the product’s access rules in the UI. Production access control and updates across devices require a backend.

Use **Share** when both teams match the published fixture. Use **Share** in the event header to link directly to a published tournament. Staff can access this under **Event info**. Locally created events, assigned bracket matchups, and score edits stay in the browser where they were made. Use **Open guest tab** to follow a local score, register a team, or buy a ticket in another tab of the same browser. A team registration or a ticket made while signed in unlocks box scores and play-by-play for that demo guest. Anonymous orders stay in the signed-out wallet and grant no player access.

After a successful online visit in a browser that supports service workers, Fieldhouse can reopen the saved schedule and local game records without a connection. The notice shows when the browser last refreshed the published schedule. Fieldhouse retries when your connection returns, and you can also choose **Check for updates**.

A game keeps its opening score, tracked shots, team adjustments, and correction history together. The scorekeeper can record a shot for the team and assign the shooter later without changing the team total. Changing the outcome or removing the shot recalculates the totals. The linked player’s history keeps games with recorded plays, including when a correction removes the last one or the game ends in a forfeit. Scores from older games can include points without individual shot records.

## Tournament mode

Roles: **Director**, **Staff** (door check-in and scoring) and **Fan / coach**.

In the static demo, open a tournament as **Organizer** and choose **Fan / coach** from the account menu. You can preview registration and ticket checkout without saving a draft, adding a team or issuing tickets. The preview checks the current fee and remaining spots. Use the **Tournament guest** account to save a practice registration or ticket.

**Setup.** A six-step wizard: event dates, divisions with team limits and pool sizes, game rules (time per game — how often a game starts on a court, turnover included — rest between games, games per day, bracket format — Gold and Silver, everyone, top 2 per pool, or pool play only — and guaranteed pool games per team), venues with court counts and hours for each day, and the entry fee. The Game rules and Courts & hours steps show whether the courts can fit the estimated games, with the slots to spare or the shortfall. A tournament without enough court time can still be saved, but its page shows a warning to the director and team registration can't open until it's fixed. Registration can't be set to close on a past date; directors close or reopen it from the tournament page instead. A new tournament's setup can be saved part-way with **Save and finish later** (closing the wizard also keeps the draft). The Tournaments page then offers **Continue “name”**, which reopens the wizard at the same step. **Start over** deletes the draft. Drafts are kept in that browser until there is a backend. Review estimates the court time needed at the division limits. If estimated demand exceeds the available slots, the director can save the event with registration closed and open it after adjusting the setup. **Schedule overrides:** rules like rest time, games per day and court turnover are guides, not walls. **Build schedule** opens the Schedule tab with two choices: **Random build** gives every game a court and time, and **Manual build** lists the games to place yourself (**Fill in the rest for me** finishes the job). Either way it's a draft only the director sees, saved on the tournament record: click a game to move it, swap it, change its teams or take it off the schedule, with Undo. **Publish schedule** shows it to everyone and closes team registration. Published games can still be moved or swapped. Breaking a rule asks first and marks the game with ⚠ on the schedule. Impossible placements stay blocked: a court or team in two games at once, a bracket game before the game that feeds it ends, or a time outside court hours.

**Registration and entry fees.** Coaches register a team into a division, enter the roster one player per row (jersey number and name; Enter moves to the next box, and blank rows are ignored) and try simulated checkout. An unsubmitted registration, roster included, is kept as a draft in that tab. Directors see collected and outstanding demo fees and can record payments of any amount, including partial payments, by cash, check, card in person or other, with an optional note. Teams show as **Paid**, **Partial** (with the balance due) or **Unpaid**, and coaches see and can pay just the remaining balance. Each payment can be undone from the confirmation message or removed later. Heads-up warnings on **Event info** link to a filtered list of teams that owe fees or have no roster, with a button to copy those coaches' emails. Selecting a team, in the Teams list or the pool standings, opens its page: record, pool place, roster and every game with results. Directors also see the coach's contact details and entry fee there, and can record payments, edit or remove the team. Fee changes apply to new registrations. Existing teams keep the fee recorded at registration.

**Scheduling.** Draws pools, then places games on courts. It respects rest time, games per day, "can't play before" requests and coaches with more than one team. It adds crossover games to meet the pool-play minimum where the field allows and can hold bracket play for the last day. Directors preview the proposed matchups, courts and times before saving. Every game needs a court and a time. Publishing elapsed start times requires confirmation.

**Game day.** The public schedule opens in List view with live matches first for the selected date and filters. Courts view shows the court timeline. Directors can move a game, open its game sheet, or push back games with **Running late**. An updated fixture shows the previous time or court in the same browser. Early starts in Scorekeeper and early results in Game sheet require confirmation. When pool play ends, directors can seed brackets from the standings and winners advance automatically.

**Stats.** Tournament participants can open a game and choose **Gamecast** to follow the latest play on the court with a running play list. Choose any play to see it on the court. **Go deeper** holds the shot chart with its period and player filters, where misses hit the rim, and the 3D replays. Scorekeepers can correct the chosen play from there. The tournament **Stats** tab includes live and final basketball games, shows public team totals and reserves player totals for tournament accounts. Records count finished games, including forfeits. Forfeited games contribute no points or player credits. A player's game count includes games with a recorded stat. Unassigned baskets and team adjustments can make the official score differ from player totals. Tournament game sheets record the result and incidents only; check-ins and sportsmanship ratings are intramural-only. Incidents identify players by team, jersey and name.

**Quick play.** Shoot around, free throws, pickup games and mini tournaments with no account or schedule. Tap makes and misses by hand, or let a court unit's cameras count them. See [Quick play on a court unit](docs/court-device.md#quick-play). Without a unit, a demo camera plays simulated shots. Sessions stay in the browser, or on the unit for signed-in staff.

**Tickets.** Each demo admission ticket covers one person on any tournament day within the browser where it was purchased. The fan pays 5% plus $0.50 per paid ticket, rounded per admission. The listed total includes the fee. A $10 ticket costs $11 and credits the director $10. Team registration has no surcharge. No money moves.

**Door check-in.** Open a demo ticket, expand **QR code** and save a screenshot. In another tab of the same browser profile, sign in as Scorekeeper or Organizer and open the event’s **Door check-in → Scan QR code**. Choose the screenshot or allow camera access over HTTPS and point at a copy of the QR code. The browser decodes it locally and immediately attempts check-in. Staff can also enter the 8-character code or find the ticket by name. Codes accept either case and optional dashes. An admitted ticket stays used until staff undo an accidental admission from **Recent check-ins**. Directors see tickets sold, demo revenue, service fees and check-in counts.

**Sample data.** Fieldhouse Hoops Classic has pool games, a bracket, and a sample ticket. Open River City Invitational to try team registration and simulated entry fees before its schedule is built.

## Intramural mode

Roles: **Admin**, **Official** and **Player**.

**League setup.** A guided, step-by-step setup with save-as-draft:
- Formats: regular season + playoffs, regular season only, or playoffs only (one-time bracket).
- Season timeline (registration, regular season and playoff dates) that opens and closes registration automatically.
- Weekly time slots: lay out each night's game times and court availability, then link times into slots that teams sign up for.
- Team limits, sportsmanship minimums for playoffs and required check-in.
- Waivers (typed, or uploaded as PDF/Word, now or later) and rules documents.
- An optional rules quiz written by the admin, with a passing score players must reach before joining a team.

**Scheduling and playoffs.**
- Round-robin schedule generation, including per-slot scheduling.
- Game length defaults to 60 minutes and can be changed under **League settings**. The scheduler checks for team and court overlaps and keeps fixtures with recorded check-ins, results, or incidents during rebuilds.
- Multiple postseason brackets per league (for example, upper and lower), with automatic byes.
- Brackets drawn in classic printed style. Admins set a court and time for each game before seeding from the final standings or arranging eligible teams by hand. Winners advance automatically.

**Game day.**
- Official game sheets: check-in, scores, forfeits, sportsmanship ratings and incident logging. When check-in is required, each team needs the sport’s minimum number of eligible players before recording play. Suspended players and players missing required waivers or quizzes can’t check in. If the league sets a sportsmanship minimum, officials rate both teams before posting a final regular-season score.
- Ejections create suspensions that must be cleared by an official or admin.

**Players.**
- Create public or private teams, invite players, handle join requests, list themselves as free agents, sign waivers and take the rules quiz.
- See their next game, schedule, standings and brackets.

**Admin dashboard.** League stage progress bars, a "next step" for every league, a needs-attention list and warnings (such as a waiver that hasn't been uploaded yet).

**Sample data.** The prototype opens with a basketball season in progress and volleyball registration.

## Run the prototype

[Open Fieldhouse on GitHub Pages](https://dyungtum.github.io/fieldhouse-intramurals/). GitHub Pages serves the files directly from the root of `main`. To run locally, serve the repo over HTTP and visit `http://localhost:3000/`.

```sh
python3 -m http.server 3000
```

| Path | Purpose |
| --- | --- |
| `index.html` | Page shell |
| `assets/styles.css` | Styles for both workspaces |
| `assets/game-day.css` | Navigation, scoreboard, game flow and player history |
| `assets/fieldhouse.css` | Shared typography, responsive match layout, event cards and dialogs |
| `src/identity.js` | Shared icons and team crests |
| `src/standings.js` | Pool standings order and tiebreakers |
| `src/team-logos.js` | Default team logos, chosen from the team's name |
| `src/app.js` | Workspace navigation, tournament and league management |
| `src/game-day.js` | Scoreboard, scorekeeper, game stats, and player history |
| `src/scoring.js` | Scoring commands, correction records, and stat calculations |
| `src/tournament-stats.js` | Team records and individual totals across games |
| `src/tickets.js` | Per-ticket pricing, QR validation and camera input |
| `assets/event.css` | Event pages, stat tables and ticket scanner |
| `src/demo-auth.js` | Fictional sign-in accounts and demo access rules |
| `src/prototype-store.js` | Loads sample records and saves browser edits and PDFs |
| `data/prototype.json` | Versioned, fictional sample data |

Run the scoring, tournament, access and ticket checks with Node.js 24.2 or later.

```sh
node --test
```

For browser regression checks, serve the static demo locally with `python3 -m http.server 3000 --bind 127.0.0.1`. With Playwright and Chromium available, run `node tests/guest-preview.cjs` for guest access and checkout. Run `node tests/game-day-ui.cjs` to check the scoring timeline, linked history and score corrections at four screen sizes. Set `CHROMIUM_PATH` to use a system Chromium installation.

## Update the sample data

Edit `data/prototype.json` in a pull request. Once it merges and GitHub Pages redeploys, visitors load the updated file the next time they open the app. Records are keyed by ID within each collection. Keep IDs stable and use matching IDs for references such as a team's `league` or a game's `home` and `away`. Dates can use ISO format or relative values such as `@today+3T18:00`. The app anchors relative dates on the browser’s first visit and keeps them stable across reloads. **Reset sample data** in Organizer Settings refreshes that date and restores the published samples.

Scores, registrations, tickets and other demo edits are stored in IndexedDB in the browser. Edited or deleted records take precedence over the published sample. To start over completely, clear this site's data in the browser. Test PDFs also live in the browser. Use fictional data for the demo, including roster names, contact information and uploaded documents.

## Audit notes

- **Deployment.** The original app rendered a Claude-only message on GitHub Pages because sign-in, shared records and PDFs depended on the Claude artifact runtime. The prototype uses a fictional profile, a checked-in JSON file, and browser storage. Existing Claude artifact records would need a separate export and migration.
- **Shared data.** GitHub works as a free, versioned source for sample data. A commit updates the published baseline. Live edits by referees, directors and players on different devices need a shared database and server-side authorization. The role picker is a demo control.
- **Payments and check-in.** Checkout is simulated. Live ticketing needs a payment provider and a server database that can validate and redeem a ticket once across devices.
- **Maintainability.** The UI and scheduling logic still share one JavaScript module and render HTML templates. Extract and test scheduling, scoring and bracket rules as those workflows grow. QR codes use [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 (MIT) and [jsQR](https://github.com/cozmo/jsQR) 1.4.0 (Apache 2.0). The decoder and its license are bundled under `assets/vendor`. DOCX uploads use Mammoth from jsDelivr when requested.

## Roadmap ideas

- Shared storage with public tournament pages and authenticated staff editing
- Real payments for entry fees and tickets
- Court cameras feeding the scorekeeper’s play log, with manual review and corrections
- Rainout and schedule-change notifications
- Sign-in with school accounts (SSO) for intramurals

## Reviewing a change

Cloudflare's existing Workers Builds integration posts a preview on each branch PR. In the PR description put the affected screen on a line starting with `Review screen: ` followed by a query string. The GitHub workflow pairs the current build with a **See it here** link. It runs only trusted base code. A new build refreshes the same comment.

- `?event=demo-river-city&signin=organizer&tab=teams` opens the director’s team list.
- `?event=demo-hoops-classic&signin=organizer&tab=door` opens check-in. Other event tabs include `board`, `divs`, `stats`, `teams`, `tickets`, and `info`. Unavailable tabs fall back to the role’s normal event view.
- `?signin=organizer&screen=setup` opens tournament setup. Use `screen=tournaments` for the directory or `?signin=parent&screen=history` for player history.

The static demo supports these links on previews and Pages. The optional username selects one of the public fictional accounts in the current tab and is removed from the URL immediately. Never include passwords in links.

### Director scheduling

In **Tournaments → New tournament → Divisions**, add one division for each age group or skill level. Each has its own format, pools and games. When two separate tournaments use the same gym, choose **Shared courts** on the tournament list to preview and save their schedules together. Identical venue and court names refer to the same physical court. Use distinct names for different locations. Existing games keep their times. Scheduling also checks coach email addresses for known matchups. Future bracket winners are unknown, so review those assignments when teams advance.

**Bracket only** uses single elimination, including byes. The initial seed order follows team names. With pools, teams normally play everyone in their pool. When every team goes on to a bracket, you can choose fewer pool games. Estimates flag problems with rest and daily limits. Check the actual draw before saving, especially for odd pools and different tournament formats sharing a venue. The scheduler searches for open slots in chronological order and cannot guarantee an optimal arrangement.

## Optional hosted pilot

GitHub Pages still runs the free browser demo. The [hosted setup guide](server/README.md) covers the same tournament screens with staff sign-in, shared SQLite data, guest registration, Stripe Connect checkout, emailed ticket codes and cross-device check-in. The server runs separately from Pages. No provider accounts or credentials are included.

Run the test suite with `node --test` on Node.js 24.2 or newer.
