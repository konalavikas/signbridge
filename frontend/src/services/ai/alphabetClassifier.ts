import type { FrameLandmarks, LandmarkPoint, SignPrediction } from '../../types/sign';

export interface AlphabetMotionTrail {
  indexTips: LandmarkPoint[];
  pinkyTips: LandmarkPoint[];
}

export function dist2D(a: LandmarkPoint, b: LandmarkPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function dist3D(a: LandmarkPoint, b: LandmarkPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.65);
}

export function selectActiveSigningHand(frame: FrameLandmarks): LandmarkPoint[] | undefined {
  const candidates = [frame.rightHand, frame.leftHand].filter(
    (h): h is LandmarkPoint[] => Boolean(h && h.length === 21 && h[0].y <= 0.84)
  );
  if (candidates.length === 0) return undefined;
  if (candidates.length === 1) return candidates[0];
  // Prefer whichever hand is raised higher in signing space
  return candidates[0][0].y <= candidates[1][0].y ? candidates[0] : candidates[1];
}

export function isFingerExtended(
  hand: LandmarkPoint[],
  tipIdx: number,
  pipIdx: number,
  mcpIdx?: number
): boolean {
  const wristCheck = dist3D(hand[tipIdx], hand[0]) > dist3D(hand[pipIdx], hand[0]) * 1.07;
  if (!wristCheck) return false;
  if (mcpIdx !== undefined) {
    return dist3D(hand[tipIdx], hand[mcpIdx]) > dist3D(hand[pipIdx], hand[mcpIdx]) * 1.32;
  }
  return true;
}

function isIndexBentHook(hand: LandmarkPoint[]): boolean {
  if (isFingerExtended(hand, 8, 6, 5)) return false;
  const palmSize = dist3D(hand[9], hand[0]) || 0.1;
  const pipRaised = dist3D(hand[6], hand[0]) > dist3D(hand[5], hand[0]) * 1.18;
  const aboveCurledMiddle =
    dist3D(hand[8], hand[0]) > dist3D(hand[12], hand[0]) * 1.12 &&
    hand[8].y < hand[12].y - palmSize * 0.1;
  const tipBent = dist3D(hand[8], hand[0]) <= dist3D(hand[6], hand[0]) * 0.99;
  return pipRaised && aboveCurledMiddle && tipBent;
}

export function isThumbExtendedOut(hand: LandmarkPoint[]): boolean {
  const palmSize = dist3D(hand[9], hand[0]) || 0.1;
  return (
    dist3D(hand[4], hand[17]) > dist3D(hand[3], hand[17]) * 1.07 &&
    dist3D(hand[4], hand[5]) > palmSize * 0.45
  );
}

function makePredictions(top: string, second: string, third: string): SignPrediction[] {
  return [
    { gloss: top, confidence: 0.87, isUnknown: false, source: 'geometric' },
    { gloss: second === top ? 'C' : second, confidence: 0.08, isUnknown: false, source: 'geometric' },
    { gloss: third === top ? 'O' : third, confidence: 0.05, isUnknown: false, source: 'geometric' },
  ];
}

function getTrailSpan(points: LandmarkPoint[]): { spanX: number; spanY: number } {
  if (points.length < 4) return { spanX: 0, spanY: 0 };
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    spanX: Math.max(...xs) - Math.min(...xs),
    spanY: Math.max(...ys) - Math.min(...ys),
  };
}

/**
 * Classifies all 26 official one-handed ASL fingerspelling letters (A–Z)
 * aligned with the ASL Alphabet chart, using 3D-aware extension ratios and dynamic J/Z trails.
 */
export function predictAlphabetFromFrame(
  frame: FrameLandmarks,
  trail?: AlphabetMotionTrail
): SignPrediction[] {
  const hand = selectActiveSigningHand(frame);
  if (!hand) {
    const anyHand = frame.rightHand || frame.leftHand;
    if (anyHand && anyHand.length === 21) {
      return [{ gloss: 'UNKNOWN', confidence: 0.35, isUnknown: true, source: 'geometric' }];
    }
    return [];
  }

  const palmSize = dist3D(hand[9], hand[0]) || 0.1;
  const thumbOut = isThumbExtendedOut(hand);
  const index = isFingerExtended(hand, 8, 6, 5);
  const middle = isFingerExtended(hand, 12, 10, 9);
  const ring = isFingerExtended(hand, 16, 14, 13);
  const pinky = isFingerExtended(hand, 20, 18, 17);

  const thumbIndexDist = dist2D(hand[4], hand[8]);
  const thumbMiddleDist = dist2D(hand[4], hand[12]);
  const isPinchingIndex = thumbIndexDist < palmSize * 0.44;

  // F: thumb + index circle, middle + ring + pinky extended upright
  if (isPinchingIndex && middle && ring && pinky) {
    return makePredictions('F', 'O', 'B');
  }

  // P & Q: extended fingers pointing downward matching chart (P = index+middle down, Q = index down)
  const indexPointingDown = index && hand[8].y > hand[5].y + palmSize * 0.32;
  if (indexPointingDown && middle && !ring && !pinky) {
    return makePredictions('P', 'K', 'Q');
  }
  if (indexPointingDown && !middle && !ring && !pinky) {
    return makePredictions('Q', 'P', 'G');
  }

  // G & H: horizontal side-pointing orientations
  const indexDx = Math.abs(hand[8].x - hand[5].x);
  const indexDy = Math.abs(hand[8].y - hand[5].y);
  const indexHorizontal = index && indexDx > indexDy * 1.2;

  if (indexHorizontal && middle && !ring && !pinky) {
    return makePredictions('H', 'U', 'G');
  }
  if (indexHorizontal && !middle && !ring && !pinky) {
    return makePredictions('G', 'H', 'L');
  }

  // L: thumb and index extended at a clean 90° L angle
  if (thumbOut && index && !middle && !ring && !pinky) {
    return makePredictions('L', 'G', 'Y');
  }

  // Y: thumb and pinky extended, index/middle/ring curled
  if (thumbOut && !index && !middle && !ring && pinky) {
    return makePredictions('Y', 'I', 'J');
  }

  // I vs J (dynamic scoop or tilted pinky): pinky only extended
  if (!thumbOut && !index && !middle && !ring && pinky) {
    const pinkySpan = trail ? getTrailSpan(trail.pinkyTips) : { spanX: 0, spanY: 0 };
    const hasDynamicJ = pinkySpan.spanX > palmSize * 0.32 && pinkySpan.spanY > palmSize * 0.22;
    const pinkyDx = Math.abs(hand[20].x - hand[17].x);
    const pinkyDy = Math.abs(hand[20].y - hand[17].y);
    if (hasDynamicJ || pinkyDx > pinkyDy * 0.72 || hand[20].y > hand[17].y) {
      return makePredictions('J', 'I', 'Y');
    }
    return makePredictions('I', 'J', 'Y');
  }

  // W: index + middle + ring extended, pinky curled
  if (index && middle && ring && !pinky) {
    return makePredictions('W', 'V', 'B');
  }

  // B: 4 fingers upright pressed together, thumb tucked across palm
  if (index && middle && ring && pinky && !thumbOut) {
    return makePredictions('B', 'C', 'E');
  }

  // R / K / V / U: index + middle extended, ring + pinky curled
  if (index && middle && !ring && !pinky) {
    const indexMiddleDist = dist2D(hand[8], hand[12]);
    const baseAxis = hand[9].x - hand[5].x;
    const tipAxis = hand[12].x - hand[8].x;
    const isCrossed = baseAxis !== 0 && tipAxis * baseAxis < 0;
    if (isCrossed || indexMiddleDist < palmSize * 0.17) {
      return makePredictions('R', 'U', 'V');
    }
    if (
      (thumbOut || dist2D(hand[4], hand[10]) < palmSize * 0.5) &&
      indexMiddleDist >= palmSize * 0.25 &&
      hand[4].y < hand[5].y + palmSize * 0.14
    ) {
      return makePredictions('K', 'V', 'P');
    }
    return indexMiddleDist >= palmSize * 0.32
      ? makePredictions('V', 'U', 'K')
      : makePredictions('U', 'V', 'R');
  }

  // D vs Z: single upright index finger (Z adds dynamic zigzag sweep or curled fist away from thumb)
  if (!thumbOut && index && !middle && !ring && !pinky) {
    const indexSpan = trail ? getTrailSpan(trail.indexTips) : { spanX: 0, spanY: 0 };
    const hasDynamicZ = indexSpan.spanX > palmSize * 0.38 && indexSpan.spanY > palmSize * 0.18;
    if (hasDynamicZ) {
      return makePredictions('Z', 'D', 'L');
    }
    if (thumbMiddleDist < palmSize * 0.48) {
      return makePredictions('D', 'Z', 'L');
    }
    return makePredictions('Z', 'D', 'L');
  }

  // X: hooked index finger
  if (isIndexBentHook(hand)) {
    return makePredictions('X', 'D', 'Z');
  }

  // O: thumb and index pinched into an arched O-ring well above MCP knuckles
  if (
    isPinchingIndex &&
    !middle &&
    !ring &&
    !pinky &&
    hand[6].y < hand[5].y - palmSize * 0.22
  ) {
    return makePredictions('O', 'C', 'E');
  }

  // C: curved C arch with open gap between thumb and curved fingers
  if (
    thumbOut &&
    thumbIndexDist >= palmSize * 0.38 &&
    thumbIndexDist <= palmSize * 1.45 &&
    dist3D(hand[8], hand[0]) > palmSize * 0.95 &&
    dist3D(hand[8], hand[0]) < palmSize * 2.05
  ) {
    return makePredictions('C', 'O', 'B');
  }

  // Closed-fist / draped ASL letters: A, E, M, N, S, T
  if (!index && !middle && !ring && !pinky) {
    // A: thumb rests straight up alongside index knuckle outside the fist
    const thumbAlongsideIndex =
      dist2D(hand[4], hand[5]) < palmSize * 0.72 &&
      hand[4].y < hand[2].y &&
      dist2D(hand[4], hand[17]) > dist2D(hand[5], hand[17]) * 0.88;
    if (thumbAlongsideIndex && !isPinchingIndex) {
      return makePredictions('A', 'S', 'T');
    }

    // E: all four fingertips curled tightly down onto tucked thumb (thumb tip sits lower than curled fingertips)
    if (
      hand[4].y > hand[8].y &&
      dist2D(hand[8], hand[4]) < palmSize * 0.62 &&
      dist2D(hand[12], hand[4]) < palmSize * 0.66
    ) {
      return makePredictions('E', 'S', 'O');
    }

    // T: thumb tip tucked between index (5) and middle (9) knuckles
    const minX59 = Math.min(hand[5].x, hand[9].x);
    const maxX59 = Math.max(hand[5].x, hand[9].x);
    if (hand[4].x >= minX59 && hand[4].x <= maxX59 && hand[4].y <= hand[5].y + palmSize * 0.3) {
      return makePredictions('T', 'N', 'S');
    }

    // N: thumb tucked under 2 fingers (between middle 9 and ring 13)
    const minX913 = Math.min(hand[9].x, hand[13].x);
    const maxX913 = Math.max(hand[9].x, hand[13].x);
    if (hand[4].x >= minX913 && hand[4].x <= maxX913 && hand[4].y > hand[6].y - palmSize * 0.12) {
      return makePredictions('N', 'M', 'T');
    }

    // M: thumb tucked under 3 fingers (between ring 13 and pinky 17)
    const minX1317 = Math.min(hand[13].x, hand[17].x);
    const maxX1317 = Math.max(hand[13].x, hand[17].x);
    if (hand[4].x >= minX1317 && hand[4].x <= maxX1317 && hand[4].y > hand[10].y - palmSize * 0.12) {
      return makePredictions('M', 'N', 'S');
    }

    // S: tight closed fist with thumb wrapped horizontally across the front
    return makePredictions('S', 'A', 'E');
  }

  return [{ gloss: 'UNKNOWN', confidence: 0.35, isUnknown: true, source: 'geometric' }];
}

/**
 * Classifies numbers 1–10 (and 0) aligned with the uploaded ASL Numbers chart.
 */
export function predictNumberFromFrame(frame: FrameLandmarks): SignPrediction[] {
  const hand = selectActiveSigningHand(frame);
  if (!hand) {
    const anyHand = frame.rightHand || frame.leftHand;
    if (anyHand && anyHand.length === 21) {
      return [{ gloss: 'UNKNOWN', confidence: 0.35, isUnknown: true, source: 'geometric' }];
    }
    return [];
  }

  const palmSize = dist3D(hand[9], hand[0]) || 0.1;
  const thumbOut = isThumbExtendedOut(hand);
  const index = isFingerExtended(hand, 8, 6, 5);
  const middle = isFingerExtended(hand, 12, 10, 9);
  const ring = isFingerExtended(hand, 16, 14, 13);
  const pinky = isFingerExtended(hand, 20, 18, 17);

  const thumbIndexDist = dist2D(hand[4], hand[8]);
  const isPinchingIndex = thumbIndexDist < palmSize * 0.44;

  // 9: extended index + middle pointing straight downward (chart #9)
  const indexPointingDown = index && hand[8].y > hand[5].y + palmSize * 0.32;
  if (indexPointingDown && middle && !ring && !pinky) {
    return makePredictions('9', '2', '7');
  }

  // 6: thumb + index circle with middle, ring, pinky upright (chart #6)
  if (isPinchingIndex && middle && ring && pinky) {
    return makePredictions('6', '9', '5');
  }

  // 5: all 5 fingers open
  if (thumbOut && index && middle && ring && pinky) {
    return makePredictions('5', '4', '3');
  }

  // 4: 4 fingers open, thumb tucked
  if (!thumbOut && index && middle && ring && pinky) {
    return makePredictions('4', '5', '3');
  }

  // 8: standard ASL 8 (index + ring + pinky extended, middle touching thumb)
  if (index && !middle && ring && pinky) {
    return makePredictions('8', '7', '6');
  }

  // 3: 3 fingers (index + middle + ring upright as shown in chart #3, or thumb + index + middle)
  if ((index && middle && ring && !pinky) || (thumbOut && index && middle && !ring && !pinky)) {
    return makePredictions('3', '8', '4');
  }

  // 7 (crossed index + middle, chart #7) vs 2 (spread V)
  if (index && middle && !ring && !pinky) {
    const indexMiddleDist = dist2D(hand[8], hand[12]);
    const baseAxis = hand[9].x - hand[5].x;
    const tipAxis = hand[12].x - hand[8].x;
    const isCrossed = baseAxis !== 0 && tipAxis * baseAxis < 0;
    if (isCrossed || indexMiddleDist < palmSize * 0.21) {
      return makePredictions('7', '2', '3');
    }
    return makePredictions('2', '7', '3');
  }

  // 1: single index finger up
  if (index && !middle && !ring && !pinky) {
    return makePredictions('1', '2', '10');
  }

  // 0 (pinched O-ring arched above knuckles) vs 10 (closed fist facing front, chart #10)
  if (
    isPinchingIndex &&
    !middle &&
    !ring &&
    !pinky &&
    hand[6].y < hand[5].y - palmSize * 0.22 &&
    dist2D(hand[4], hand[12]) < palmSize * 0.58
  ) {
    return makePredictions('0', '10', '6');
  }

  if (!index && !middle && !ring && !pinky) {
    return makePredictions('10', '0', '1');
  }

  return [{ gloss: 'UNKNOWN', confidence: 0.35, isUnknown: true, source: 'geometric' }];
}

function getHandFeatures(hand: LandmarkPoint[]) {
  const palm = dist3D(hand[9], hand[0]) || 0.1;
  const thumbOut = isThumbExtendedOut(hand);
  const index = isFingerExtended(hand, 8, 6, 5);
  const middle = isFingerExtended(hand, 12, 10, 9);
  const ring = isFingerExtended(hand, 16, 14, 13);
  const pinky = isFingerExtended(hand, 20, 18, 17);
  const openCount = [index, middle, ring, pinky].filter(Boolean).length;
  const thumbIndexDist = dist2D(hand[4], hand[8]);
  const isPinched = thumbIndexDist < palm * 0.48;
  const isHooked = isIndexBentHook(hand);
  const indexDx = Math.abs(hand[8].x - hand[5].x);
  const indexDy = Math.abs(hand[8].y - hand[5].y);
  const indexHorizontal = index && indexDx > indexDy * 1.15;
  const palmDx = Math.abs(hand[12].x - hand[0].x);
  const palmDy = Math.abs(hand[12].y - hand[0].y);
  const palmCenter = {
    x: (hand[0].x + hand[9].x) / 2,
    y: (hand[0].y + hand[9].y) / 2,
    z: (hand[0].z + hand[9].z) / 2,
  };
  return {
    hand,
    palm,
    thumbOut,
    index,
    middle,
    ring,
    pinky,
    openCount,
    thumbIndexDist,
    isPinched,
    isHooked,
    indexDx,
    indexDy,
    indexHorizontal,
    palmDx,
    palmDy,
    palmCenter,
  };
}

/**
 * Classifies Indian Sign Language (ISLRTC standard A–Z) alphabets:
 * supports both two-handed ISL letters (A, B, D, E, F, G, H, J, K, M, N, P, Q, R, S, T, W, X, Y, Z)
 * and one-handed ISL letters (C, I, L, O, U, V), with single-hand fallback.
 */
export function predictIslAlphabetFromFrame(
  frame: FrameLandmarks,
  trail?: AlphabetMotionTrail
): SignPrediction[] {
  const left =
    frame.leftHand && frame.leftHand.length === 21 && frame.leftHand[0].y <= 0.88
      ? frame.leftHand
      : undefined;
  const right =
    frame.rightHand && frame.rightHand.length === 21 && frame.rightHand[0].y <= 0.88
      ? frame.rightHand
      : undefined;

  if (!left && !right) {
    const anyHand = frame.rightHand || frame.leftHand;
    if (anyHand && anyHand.length === 21) {
      return [{ gloss: 'UNKNOWN', confidence: 0.35, isUnknown: true, source: 'geometric' }];
    }
    return [];
  }

  // Two-handed ISL alphabet rules aligned with the official ISLRTC chart
  if (left && right) {
    const f1 = getHandFeatures(left);
    const f2 = getHandFeatures(right);
    const scale = (f1.palm + f2.palm) / 2 || 0.1;
    const thumbTipDist = dist2D(left[4], right[4]) / scale;
    const indexTipDist = dist2D(left[8], right[8]) / scale;
    const pinkyTipDist = dist2D(left[20], right[20]) / scale;
    const pip6Dist = dist2D(left[6], right[6]) / scale;
    const mcp9Dist = dist2D(left[9], right[9]) / scale;

    // A: two closed fists with thumbs upright touching tip-to-tip
    if (
      f1.openCount === 0 &&
      f2.openCount === 0 &&
      thumbTipDist < 0.85 &&
      (f1.thumbOut || left[4].y < left[2].y) &&
      (f2.thumbOut || right[4].y < right[2].y)
    ) {
      return makePredictions('A', 'B', 'G');
    }

    // S: curled/pinky hooks interlocked at lower front
    if (
      !f1.index &&
      !f1.middle &&
      !f1.ring &&
      !f2.index &&
      !f2.middle &&
      !f2.ring &&
      ((f1.pinky && f2.pinky && pinkyTipDist < 1.05) || pinkyTipDist < 0.72)
    ) {
      return makePredictions('S', 'A', 'G');
    }

    // B: both hands pinched/curled rings touching side-by-side at thumbs & index tips
    if (
      f1.openCount <= 1 &&
      f2.openCount <= 1 &&
      thumbTipDist < 0.95 &&
      indexTipDist < 0.95 &&
      (f1.isPinched || f2.isPinched)
    ) {
      return makePredictions('B', 'O', 'A');
    }

    // G: two closed fists stacked vertically
    if (
      f1.openCount === 0 &&
      f2.openCount === 0 &&
      Math.abs(left[9].y - right[9].y) > scale * 0.4 &&
      mcp9Dist < 1.6
    ) {
      return makePredictions('G', 'A', 'S');
    }

    // Asymmetric pairs where either hand can be active (a) vs base/support (b)
    for (const [a, b] of [
      [f1, f2],
      [f2, f1],
    ]) {
      // T: horizontal index touching top tip of upright index
      if (
        a.indexHorizontal &&
        b.index &&
        !b.indexHorizontal &&
        b.openCount === 1 &&
        (dist2D(a.hand[8], b.hand[8]) / scale < 0.9 ||
          dist2D(a.hand[7], b.hand[8]) / scale < 0.9 ||
          dist2D(a.hand[6], b.hand[8]) / scale < 0.85)
      ) {
        return makePredictions('T', 'E', 'X');
      }

      // P: upright index with opposite pinched thumb+index ring near top tip
      if (
        b.index &&
        b.openCount === 1 &&
        (a.isPinched || a.thumbIndexDist < a.palm * 0.62) &&
        a.openCount <= 1 &&
        (dist2D(a.hand[8], b.hand[7]) / scale < 0.95 ||
          dist2D(a.hand[4], b.hand[7]) / scale < 0.95)
      ) {
        return makePredictions('P', 'D', 'Q');
      }

      // D: upright index with opposite thumb+index forming a large D loop spanning top & base
      if (
        b.index &&
        b.openCount === 1 &&
        a.thumbOut &&
        a.openCount <= 2 &&
        dist2D(a.hand[8], b.hand[8]) / scale < 1.0 &&
        dist2D(a.hand[4], b.hand[5]) / scale < 1.15
      ) {
        return makePredictions('D', 'P', 'K');
      }

      // K: upright index with opposite bent/hooked index touching middle knuckle
      if (
        b.index &&
        b.openCount === 1 &&
        (a.isHooked || (!a.index && a.openCount === 0 && dist3D(a.hand[6], a.hand[0]) > a.palm * 0.95)) &&
        (dist2D(a.hand[6], b.hand[6]) / scale < 0.95 ||
          dist2D(a.hand[8], b.hand[6]) / scale < 0.95)
      ) {
        return makePredictions('K', 'R', 'T');
      }

      // Y: open thumb+index V/L on base hand with active index pointing to thumb-index crook
      const crook = {
        x: (b.hand[2].x + b.hand[5].x) / 2,
        y: (b.hand[2].y + b.hand[5].y) / 2,
        z: 0,
      };
      if (
        a.index &&
        a.openCount === 1 &&
        b.thumbOut &&
        b.index &&
        !b.middle &&
        dist2D(a.hand[8], crook) / scale < 0.95
      ) {
        return makePredictions('Y', 'J', 'K');
      }

      // Q: pinched/curved O-ring on one hand + active index hooking into bottom/side of ring
      if (
        a.index &&
        a.openCount === 1 &&
        (b.isPinched || (b.thumbOut && b.thumbIndexDist < b.palm * 0.85)) &&
        b.openCount <= 1 &&
        dist2D(a.hand[8], b.hand[4]) / scale < 0.95
      ) {
        return makePredictions('Q', 'P', 'D');
      }

      // M: 3 fingers (index + middle + ring) resting across open palm
      if (
        b.openCount >= 3 &&
        a.index &&
        a.middle &&
        a.ring &&
        !a.pinky &&
        dist2D(a.hand[12], b.palmCenter) / scale < 1.25
      ) {
        return makePredictions('M', 'N', 'H');
      }

      // N: 2 fingers (index + middle) resting across open palm
      if (
        b.openCount >= 3 &&
        a.index &&
        a.middle &&
        !a.ring &&
        !a.pinky &&
        dist2D(a.hand[8], b.palmCenter) / scale < 1.25
      ) {
        return makePredictions('N', 'M', 'H');
      }

      // J: open palm + thumb out, active index sliding/touching thumb base
      if (
        b.openCount >= 3 &&
        b.thumbOut &&
        a.index &&
        a.openCount === 1 &&
        (dist2D(a.hand[8], b.hand[2]) / scale < 1.0 ||
          dist2D(a.hand[8], b.hand[4]) / scale < 1.0)
      ) {
        return makePredictions('J', 'R', 'Y');
      }

      // R: curved/bent single index resting on open upward palm
      if (
        b.openCount >= 3 &&
        !a.middle &&
        !a.ring &&
        !a.pinky &&
        (a.isHooked || a.index) &&
        (dist2D(a.hand[6], b.palmCenter) / scale < 1.15 ||
          dist2D(a.hand[8], b.palmCenter) / scale < 1.15)
      ) {
        return makePredictions('R', 'J', 'N');
      }

      // Z: upright flat palm + horizontal flat palm touching center perpendicularly
      if (
        b.openCount >= 3 &&
        a.openCount >= 3 &&
        b.palmDy > b.palmDx * 1.15 &&
        a.palmDx > a.palmDy * 1.05 &&
        dist2D(a.hand[12], b.palmCenter) / scale < 1.2
      ) {
        return makePredictions('Z', 'H', 'T');
      }
    }

    // X: two single index fingers crossing near midpoints
    if (
      f1.index &&
      f1.openCount === 1 &&
      f2.index &&
      f2.openCount === 1 &&
      pip6Dist < 0.9 &&
      indexTipDist >= 0.35
    ) {
      return makePredictions('X', 'E', 'T');
    }

    // E: two single index tips touching at peak angle
    if (
      f1.index &&
      f1.openCount === 1 &&
      f2.index &&
      f2.openCount === 1 &&
      indexTipDist < 0.78
    ) {
      return makePredictions('E', 'T', 'X');
    }

    // F: both hands extend 2 fingers (index + middle) crossing/stacked
    if (
      f1.openCount === 2 &&
      f2.openCount === 2 &&
      (pip6Dist < 1.15 || dist2D(left[8], right[6]) / scale < 1.15)
    ) {
      return makePredictions('F', 'N', 'H');
    }

    // W (interlocked open spread fingers near center) vs H (overlapping flat palms)
    if (f1.openCount >= 3 && f2.openCount >= 3) {
      const idxSpread1 = dist2D(left[8], left[12]) / f1.palm;
      const idxSpread2 = dist2D(right[8], right[12]) / f2.palm;
      if (mcp9Dist < 1.15 && (idxSpread1 > 0.28 || idxSpread2 > 0.28)) {
        return makePredictions('W', 'H', 'M');
      }
      if (mcp9Dist < 1.85 || dist2D(left[8], f2.palmCenter) / scale < 1.35) {
        return makePredictions('H', 'Z', 'W');
      }
    }
  }

  // One-handed ISL letters (C, I, L, O, U, V) + clean single-hand fallback
  const primary = selectActiveSigningHand(frame);
  if (primary) {
    const f = getHandFeatures(primary);

    // V vs U: upright index + middle
    if (f.index && f.middle && !f.ring && !f.pinky && !f.indexHorizontal) {
      const spread = dist2D(primary[8], primary[12]) / f.palm;
      return spread >= 0.25 ? makePredictions('V', 'U', 'K') : makePredictions('U', 'V', 'R');
    }

    // L: upright vertical palm/index with thumb extended at 90°
    if (
      f.thumbOut &&
      ((f.index && !f.middle && !f.ring && !f.pinky) ||
        (f.openCount >= 3 &&
          Math.abs(primary[4].x - primary[2].x) > f.palm * 0.42 &&
          Math.abs(primary[8].y - primary[5].y) > f.palm * 0.6))
    ) {
      return makePredictions('L', 'Y', 'V');
    }

    // I: single upright index finger pointing near cheek/upward
    if (!f.thumbOut && f.index && !f.middle && !f.ring && !f.pinky && !f.indexHorizontal) {
      return makePredictions('I', 'L', 'D');
    }

    // O: thumb & index pinched into closed ring
    if (f.isPinched && !f.middle && !f.ring && !f.pinky) {
      return makePredictions('O', 'C', 'B');
    }

    // C: curved C arch
    if (
      f.thumbOut &&
      f.thumbIndexDist >= f.palm * 0.36 &&
      f.thumbIndexDist <= f.palm * 1.48 &&
      dist3D(primary[8], primary[0]) > f.palm * 0.92 &&
      dist3D(primary[8], primary[0]) < f.palm * 2.08
    ) {
      return makePredictions('C', 'O', 'B');
    }
  }

  return predictAlphabetFromFrame(frame, trail);
}
