/*
 * Drift Bay - level data.
 * Plain data only. Coordinates use the logical 1280 x 720 canvas.
 * Bay floor: x 28..1252, y 104..688.
 * par: [three-star time in seconds, two-star time in seconds].
 */
(function (root) {
  "use strict";

  var LEVELS = [
    {
      "id": 1,
      "name": "FIRST DRIFT",
      "start": { "x": 130, "y": 600 },
      "dock": { "x": 1090, "y": 200, "limit": 60 },
      "cargo": [10],
      "brake": 100,
      "par": [20, 30],
      "obstacles": [
        { "type": "crate", "x": 540, "y": 255, "w": 72, "h": 60, "angle": -0.06 },
        { "type": "tank", "x": 900, "y": 545, "r": 30 }
      ]
    },
    {
      "id": 2,
      "name": "OFF AXIS",
      "start": { "x": 120, "y": 180 },
      "dock": { "x": 1090, "y": 520, "limit": 58 },
      "cargo": [12],
      "brake": 100,
      "par": [20, 30],
      "obstacles": [
        { "type": "girder", "x": 620, "y": 380, "w": 48, "h": 190, "angle": 0 },
        { "type": "crate", "x": 350, "y": 505, "w": 64, "h": 64, "angle": 0.08 },
        { "type": "crate", "x": 880, "y": 180, "w": 70, "h": 58, "angle": -0.05 }
      ]
    },
    {
      "id": 3,
      "name": "CROSSING",
      "start": { "x": 120, "y": 600 },
      "dock": { "x": 1120, "y": 180, "limit": 58 },
      "cargo": [12],
      "brake": 100,
      "par": [20, 31],
      "obstacles": [
        { "type": "girder", "x": 500, "y": 234, "w": 36, "h": 260, "angle": 0 },
        { "type": "girder", "x": 800, "y": 558, "w": 36, "h": 260, "angle": 0 },
        { "type": "crate", "x": 500, "y": 590, "w": 58, "h": 58, "angle": 0.04 },
        { "type": "crate", "x": 800, "y": 175, "w": 58, "h": 58, "angle": -0.07 }
      ]
    },
    {
      "id": 4,
      "name": "TWO CRATES",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1130, "y": 180, "limit": 58 },
      "cargo": [9, 9],
      "brake": 100,
      "par": [22, 32],
      "obstacles": [
        { "type": "tank", "x": 640, "y": 396, "r": 32 },
        { "type": "crate", "x": 500, "y": 396, "w": 70, "h": 70, "angle": 0.05 },
        { "type": "crate", "x": 780, "y": 396, "w": 70, "h": 70, "angle": -0.04 },
        { "type": "crate", "x": 300, "y": 560, "w": 56, "h": 56, "angle": 0.09 },
        { "type": "tank", "x": 1010, "y": 590, "r": 26 }
      ]
    },
    {
      "id": 5,
      "name": "HOOK TURN",
      "start": { "x": 130, "y": 170 },
      "dock": { "x": 1110, "y": 170, "limit": 56 },
      "cargo": [12],
      "brake": 100,
      "par": [24, 35],
      "obstacles": [
        { "type": "girder", "x": 640, "y": 322, "w": 36, "h": 436, "angle": 0 },
        { "type": "crate", "x": 350, "y": 490, "w": 70, "h": 64, "angle": -0.05 },
        { "type": "tank", "x": 960, "y": 500, "r": 34 }
      ]
    },
    {
      "id": 6,
      "name": "SLUICE",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1120, "y": 170, "limit": 55 },
      "cargo": [12],
      "brake": 95,
      "par": [30, 42],
      "obstacles": [
        { "type": "girder", "x": 430, "y": 494, "w": 36, "h": 388, "angle": 0 },
        { "type": "girder", "x": 800, "y": 287, "w": 36, "h": 366, "angle": 0 },
        { "type": "crate", "x": 620, "y": 400, "w": 52, "h": 52, "angle": 0.1 },
        { "type": "tank", "x": 1060, "y": 560, "r": 30 }
      ]
    },
    {
      "id": 7,
      "name": "RAILS",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1130, "y": 180, "limit": 56 },
      "cargo": [12],
      "brake": 95,
      "par": [23, 34],
      "obstacles": [
        { "type": "girder", "x": 600, "y": 280, "w": 600, "h": 30, "angle": 0 },
        { "type": "girder", "x": 680, "y": 470, "w": 600, "h": 30, "angle": 0 },
        { "type": "crate", "x": 240, "y": 300, "w": 66, "h": 60, "angle": 0.06 },
        { "type": "crate", "x": 410, "y": 590, "w": 58, "h": 52, "angle": -0.08 }
      ]
    },
    {
      "id": 8,
      "name": "CHICANE",
      "start": { "x": 110, "y": 180 },
      "dock": { "x": 1120, "y": 520, "limit": 55 },
      "cargo": [12],
      "brake": 95,
      "par": [25, 37],
      "obstacles": [
        { "type": "girder", "x": 380, "y": 262, "w": 36, "h": 316, "angle": 0 },
        { "type": "girder", "x": 650, "y": 524, "w": 36, "h": 328, "angle": 0 },
        { "type": "girder", "x": 920, "y": 277, "w": 36, "h": 346, "angle": 0 },
        { "type": "crate", "x": 380, "y": 170, "w": 66, "h": 62, "angle": 0.03 },
        { "type": "crate", "x": 650, "y": 620, "w": 60, "h": 52, "angle": -0.06 },
        { "type": "crate", "x": 920, "y": 185, "w": 64, "h": 58, "angle": 0.07 }
      ]
    },
    {
      "id": 9,
      "name": "SPLIT BERTH",
      "start": { "x": 650, "y": 630 },
      "dock": { "x": 1130, "y": 180, "limit": 56 },
      "cargo": [14],
      "brake": 90,
      "par": [20, 30],
      "obstacles": [
        { "type": "girder", "x": 640, "y": 405, "w": 190, "h": 180, "angle": 0 },
        { "type": "crate", "x": 300, "y": 580, "w": 66, "h": 60, "angle": 0.06 },
        { "type": "crate", "x": 980, "y": 580, "w": 66, "h": 60, "angle": -0.04 },
        { "type": "crate", "x": 300, "y": 245, "w": 64, "h": 58, "angle": -0.07 },
        { "type": "crate", "x": 1000, "y": 410, "w": 64, "h": 58, "angle": 0.05 }
      ]
    },
    {
      "id": 10,
      "name": "LOW CEILING",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1130, "y": 175, "limit": 56 },
      "cargo": [14],
      "brake": 85,
      "par": [24, 35],
      "obstacles": [
        { "type": "girder", "x": 575, "y": 420, "w": 950, "h": 36, "angle": 0 },
        { "type": "crate", "x": 350, "y": 570, "w": 66, "h": 60, "angle": -0.04 },
        { "type": "crate", "x": 760, "y": 590, "w": 60, "h": 54, "angle": 0.06 },
        { "type": "tank", "x": 1080, "y": 300, "r": 28 }
      ]
    },
    {
      "id": 11,
      "name": "SLIDING GATE",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1130, "y": 180, "limit": 55 },
      "cargo": [12],
      "brake": 95,
      "par": [34, 46],
      "obstacles": [
        { "type": "girder", "x": 640, "y": 204, "w": 36, "h": 200, "angle": 0 },
        { "type": "girder", "x": 640, "y": 596, "w": 36, "h": 184, "angle": 0 },
        { "type": "girder", "x": 640, "y": 404, "w": 46, "h": 150, "angle": 0, "mx": 0, "my": 140, "period": 6.2, "phase": 0.0 },
        { "type": "crate", "x": 350, "y": 300, "w": 64, "h": 58, "angle": 0.05 },
        { "type": "crate", "x": 900, "y": 520, "w": 66, "h": 60, "angle": -0.06 }
      ]
    },
    {
      "id": 12,
      "name": "PENDULUM",
      "start": { "x": 130, "y": 180 },
      "dock": { "x": 1120, "y": 520, "limit": 56 },
      "cargo": [12],
      "brake": 92,
      "par": [32, 45],
      "obstacles": [
        { "type": "girder", "x": 480, "y": 300, "w": 36, "h": 240, "angle": 0, "mx": 0, "my": 130, "period": 5.2, "phase": 0.0 },
        { "type": "girder", "x": 800, "y": 470, "w": 36, "h": 240, "angle": 0, "mx": 0, "my": 120, "period": 5.8, "phase": 0.35 },
        { "type": "crate", "x": 640, "y": 380, "w": 80, "h": 70, "angle": 0.08 },
        { "type": "crate", "x": 1090, "y": 260, "w": 60, "h": 56, "angle": -0.05 }
      ]
    },
    {
      "id": 13,
      "name": "COUNTERWEIGHT",
      "start": { "x": 640, "y": 630 },
      "dock": { "x": 640, "y": 170, "limit": 55 },
      "cargo": [22],
      "brake": 85,
      "par": [20, 30],
      "obstacles": [
        { "type": "tank", "x": 640, "y": 396, "r": 48 },
        { "type": "girder", "x": 340, "y": 396, "w": 150, "h": 36, "angle": 0, "mx": 70, "my": 0, "period": 6.4, "phase": 0.0 },
        { "type": "girder", "x": 940, "y": 396, "w": 150, "h": 36, "angle": 0, "mx": -70, "my": 0, "period": 6.4, "phase": 0.5 },
        { "type": "crate", "x": 350, "y": 570, "w": 70, "h": 64, "angle": 0.04 },
        { "type": "crate", "x": 930, "y": 570, "w": 70, "h": 64, "angle": -0.05 },
        { "type": "crate", "x": 350, "y": 230, "w": 70, "h": 64, "angle": 0.07 },
        { "type": "crate", "x": 930, "y": 230, "w": 70, "h": 64, "angle": -0.04 }
      ]
    },
    {
      "id": 14,
      "name": "TANDEM",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1130, "y": 180, "limit": 55 },
      "cargo": [8, 8],
      "brake": 90,
      "par": [40, 52],
      "obstacles": [
        { "type": "girder", "x": 430, "y": 224, "w": 34, "h": 240, "angle": 0 },
        { "type": "girder", "x": 430, "y": 604, "w": 34, "h": 168, "angle": 0 },
        { "type": "girder", "x": 430, "y": 432, "w": 46, "h": 140, "angle": 0, "mx": 0, "my": 135, "period": 5.6, "phase": 0.0 },
        { "type": "girder", "x": 870, "y": 190, "w": 34, "h": 172, "angle": 0 },
        { "type": "girder", "x": 870, "y": 567, "w": 34, "h": 242, "angle": 0 },
        { "type": "girder", "x": 870, "y": 361, "w": 46, "h": 140, "angle": 0, "mx": 0, "my": 135, "period": 5.6, "phase": 0.5 },
        { "type": "crate", "x": 250, "y": 250, "w": 64, "h": 58, "angle": 0.06 },
        { "type": "crate", "x": 650, "y": 580, "w": 66, "h": 58, "angle": -0.06 },
        { "type": "crate", "x": 1090, "y": 530, "w": 60, "h": 56, "angle": 0.05 }
      ]
    },
    {
      "id": 15,
      "name": "THREAD",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1130, "y": 180, "limit": 50 },
      "cargo": [10],
      "brake": 80,
      "par": [25, 36],
      "obstacles": [
        { "type": "girder", "x": 350, "y": 252, "w": 34, "h": 296, "angle": 0 },
        { "type": "girder", "x": 350, "y": 604, "w": 34, "h": 168, "angle": 0 },
        { "type": "girder", "x": 650, "y": 197, "w": 34, "h": 186, "angle": 0 },
        { "type": "girder", "x": 650, "y": 549, "w": 34, "h": 278, "angle": 0 },
        { "type": "girder", "x": 950, "y": 252, "w": 34, "h": 296, "angle": 0 },
        { "type": "girder", "x": 950, "y": 604, "w": 34, "h": 168, "angle": 0 },
        { "type": "tank", "x": 1120, "y": 620, "r": 26 }
      ]
    },
    {
      "id": 16,
      "name": "CROSS TRAFFIC",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1130, "y": 180, "limit": 55 },
      "cargo": [12],
      "brake": 90,
      "par": [30, 42],
      "obstacles": [
        { "type": "girder", "x": 480, "y": 380, "w": 34, "h": 220, "angle": 0, "mx": 0, "my": 150, "period": 5.2, "phase": 0.0 },
        { "type": "girder", "x": 850, "y": 390, "w": 280, "h": 34, "angle": 0, "mx": 0, "my": 150, "period": 4.8, "phase": 0.3 },
        { "type": "tank", "x": 640, "y": 390, "r": 36 },
        { "type": "crate", "x": 320, "y": 250, "w": 70, "h": 62, "angle": 0.05 },
        { "type": "crate", "x": 1040, "y": 560, "w": 64, "h": 60, "angle": -0.06 }
      ]
    },
    {
      "id": 17,
      "name": "METRONOME",
      "start": { "x": 120, "y": 180 },
      "dock": { "x": 1130, "y": 520, "limit": 54 },
      "cargo": [12],
      "brake": 88,
      "par": [23, 34],
      "obstacles": [
        { "type": "girder", "x": 640, "y": 192, "w": 34, "h": 176, "angle": 0 },
        { "type": "girder", "x": 640, "y": 624, "w": 34, "h": 128, "angle": 0 },
        { "type": "girder", "x": 640, "y": 340, "w": 220, "h": 30, "angle": 0, "mx": 0, "my": 45, "period": 4.8, "phase": 0.0 },
        { "type": "girder", "x": 640, "y": 500, "w": 220, "h": 30, "angle": 0, "mx": 0, "my": 45, "period": 4.8, "phase": 0.5 },
        { "type": "crate", "x": 320, "y": 550, "w": 70, "h": 62, "angle": 0.04 },
        { "type": "crate", "x": 980, "y": 240, "w": 64, "h": 58, "angle": -0.05 }
      ]
    },
    {
      "id": 18,
      "name": "TWIN GATE",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1130, "y": 180, "limit": 52 },
      "cargo": [9, 9],
      "brake": 82,
      "par": [40, 52],
      "obstacles": [
        { "type": "girder", "x": 400, "y": 227, "w": 34, "h": 246, "angle": 0 },
        { "type": "girder", "x": 400, "y": 579, "w": 34, "h": 218, "angle": 0 },
        { "type": "girder", "x": 400, "y": 410, "w": 46, "h": 100, "angle": 0, "mx": 0, "my": 95, "period": 5.2, "phase": 0.0 },
        { "type": "girder", "x": 840, "y": 177, "w": 34, "h": 146, "angle": 0 },
        { "type": "girder", "x": 840, "y": 529, "w": 34, "h": 318, "angle": 0 },
        { "type": "girder", "x": 840, "y": 310, "w": 46, "h": 100, "angle": 0, "mx": 0, "my": 95, "period": 5.6, "phase": 0.5 },
        { "type": "crate", "x": 620, "y": 570, "w": 64, "h": 58, "angle": 0.05 },
        { "type": "crate", "x": 250, "y": 240, "w": 64, "h": 58, "angle": -0.06 }
      ]
    },
    {
      "id": 19,
      "name": "TURNSTILE",
      "start": { "x": 150, "y": 620 },
      "dock": { "x": 640, "y": 396, "limit": 50, "r": 52 },
      "cargo": [10],
      "brake": 80,
      "rotationSpeed": 0.42,
      "par": [20, 30],
      "obstacles": [
        { "type": "girder", "x": 795, "y": 396, "w": 130, "h": 20, "angle": 0 },
        { "type": "girder", "x": 562.5, "y": 530.234, "w": 130, "h": 20, "angle": 2.0944 },
        { "type": "girder", "x": 562.5, "y": 261.766, "w": 130, "h": 20, "angle": 4.1888 },
        { "type": "crate", "x": 767.5, "y": 616.836, "w": 60, "h": 44, "angle": 2.618 },
        { "type": "crate", "x": 385, "y": 396, "w": 60, "h": 44, "angle": 4.7124 },
        { "type": "crate", "x": 767.5, "y": 175.164, "w": 60, "h": 44, "angle": 0.5236 }
      ]
    },
    {
      "id": 20,
      "name": "RING ROAD",
      "start": { "x": 170, "y": 610 },
      "dock": { "x": 1110, "y": 180, "limit": 52 },
      "cargo": [14],
      "brake": 80,
      "par": [31, 44],
      "obstacles": [
        { "type": "tank", "x": 640, "y": 396, "r": 100 },
        { "type": "crate", "x": 640, "y": 205, "w": 92, "h": 58, "angle": 0.03 },
        { "type": "crate", "x": 640, "y": 586, "w": 92, "h": 58, "angle": -0.04 },
        { "type": "crate", "x": 398, "y": 396, "w": 58, "h": 92, "angle": 0.05 },
        { "type": "crate", "x": 882, "y": 396, "w": 58, "h": 92, "angle": -0.05 }
      ]
    },
    {
      "id": 21,
      "name": "DRY TANK",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1130, "y": 180, "limit": 52 },
      "cargo": [14],
      "brake": 50,
      "par": [26, 38],
      "obstacles": [
        { "type": "girder", "x": 640, "y": 217, "w": 36, "h": 226, "angle": 0 },
        { "type": "girder", "x": 640, "y": 619, "w": 36, "h": 138, "angle": 0 },
        { "type": "crate", "x": 360, "y": 560, "w": 66, "h": 60, "angle": 0.05 },
        { "type": "crate", "x": 940, "y": 220, "w": 64, "h": 58, "angle": -0.06 },
        { "type": "tank", "x": 1100, "y": 560, "r": 30 }
      ]
    },
    {
      "id": 22,
      "name": "NEEDLE",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1130, "y": 180, "limit": 50 },
      "cargo": [12],
      "brake": 90,
      "par": [23, 34],
      "obstacles": [
        { "type": "girder", "x": 640, "y": 237, "w": 36, "h": 266, "angle": 0 },
        { "type": "girder", "x": 640, "y": 569, "w": 36, "h": 238, "angle": 0 },
        { "type": "crate", "x": 300, "y": 250, "w": 66, "h": 60, "angle": 0.06 },
        { "type": "crate", "x": 950, "y": 560, "w": 66, "h": 60, "angle": -0.05 }
      ]
    },
    {
      "id": 23,
      "name": "SHIFT CHANGE",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1130, "y": 180, "limit": 52 },
      "cargo": [8, 8],
      "brake": 80,
      "par": [40, 52],
      "obstacles": [
        { "type": "girder", "x": 430, "y": 207, "w": 34, "h": 206, "angle": 0 },
        { "type": "girder", "x": 430, "y": 579, "w": 34, "h": 218, "angle": 0 },
        { "type": "girder", "x": 430, "y": 390, "w": 46, "h": 112, "angle": 0, "mx": 0, "my": 120, "period": 5.6, "phase": 0.0 },
        { "type": "girder", "x": 860, "y": 202, "w": 34, "h": 196, "angle": 0 },
        { "type": "girder", "x": 860, "y": 574, "w": 34, "h": 228, "angle": 0 },
        { "type": "girder", "x": 860, "y": 380, "w": 46, "h": 112, "angle": 0, "mx": 0, "my": 120, "period": 5.2, "phase": 0.35 },
        { "type": "crate", "x": 640, "y": 570, "w": 62, "h": 56, "angle": 0.04 },
        { "type": "crate", "x": 220, "y": 220, "w": 62, "h": 58, "angle": -0.06 }
      ]
    },
    {
      "id": 24,
      "name": "BRAKE YARD",
      "start": { "x": 120, "y": 180 },
      "dock": { "x": 1130, "y": 520, "limit": 50 },
      "cargo": [18],
      "brake": 58,
      "par": [37, 50],
      "obstacles": [
        { "type": "girder", "x": 450, "y": 177, "w": 34, "h": 146, "angle": 0 },
        { "type": "girder", "x": 450, "y": 554, "w": 34, "h": 268, "angle": 0 },
        { "type": "girder", "x": 450, "y": 335, "w": 46, "h": 116, "angle": 0, "mx": 0, "my": 125, "period": 5.4, "phase": 0.1 },
        { "type": "girder", "x": 850, "y": 242, "w": 34, "h": 276, "angle": 0 },
        { "type": "girder", "x": 850, "y": 619, "w": 34, "h": 138, "angle": 0 },
        { "type": "girder", "x": 850, "y": 465, "w": 46, "h": 116, "angle": 0, "mx": 0, "my": 125, "period": 5.8, "phase": 0.55 },
        { "type": "crate", "x": 650, "y": 570, "w": 62, "h": 56, "angle": 0.05 },
        { "type": "crate", "x": 240, "y": 560, "w": 62, "h": 56, "angle": -0.06 }
      ]
    },
    {
      "id": 25,
      "name": "LAST BERTH",
      "start": { "x": 120, "y": 610 },
      "dock": { "x": 1130, "y": 170, "limit": 48 },
      "cargo": [11, 11],
      "brake": 68,
      "par": [45, 60],
      "obstacles": [
        { "type": "girder", "x": 380, "y": 172, "w": 34, "h": 136, "angle": 0 },
        { "type": "girder", "x": 380, "y": 554, "w": 34, "h": 268, "angle": 0 },
        { "type": "girder", "x": 380, "y": 330, "w": 46, "h": 124, "angle": 0, "mx": 0, "my": 130, "period": 5.6, "phase": 0.0 },
        { "type": "girder", "x": 640, "y": 500, "w": 260, "h": 34, "angle": 0, "mx": 0, "my": 90, "period": 4.8, "phase": 0.2 },
        { "type": "girder", "x": 890, "y": 252, "w": 34, "h": 296, "angle": 0 },
        { "type": "girder", "x": 890, "y": 624, "w": 34, "h": 128, "angle": 0 },
        { "type": "girder", "x": 890, "y": 480, "w": 46, "h": 124, "angle": 0, "mx": 0, "my": 130, "period": 5.2, "phase": 0.35 },
        { "type": "crate", "x": 230, "y": 220, "w": 62, "h": 56, "angle": 0.05 },
        { "type": "crate", "x": 650, "y": 180, "w": 68, "h": 60, "angle": -0.05 },
        { "type": "crate", "x": 1080, "y": 520, "w": 60, "h": 56, "angle": 0.04 }
      ]
    }
  ];

  if (typeof module !== "undefined" && module.exports) {
    module.exports = LEVELS;
  }
  root.DRIFT_BAY_LEVELS = LEVELS;
})(typeof globalThis !== "undefined" ? globalThis : this);
