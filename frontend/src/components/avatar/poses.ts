/** Joint angles for each demonstration pose. "r" and "l" are the avatar's own right and left. */

const HALF = Math.PI / 2;

export interface PoseTargets {
  rShoulderZ: number;
  rShoulderX: number;
  rShoulderY: number;
  rElbowX: number;
  rWristX: number;
  rWristY: number;
  rWristZ: number;
  lShoulderZ: number;
  lShoulderX: number;
  lShoulderY: number;
  lElbowX: number;
  lWristX: number;
  lWristY: number;
  lWristZ: number;
  headY: number;
  headX: number;
  browLift: number;
  rFingers: [number, number, number, number, number]; // 0 = open, 1.45 = curled
  lFingers: [number, number, number, number, number];
}

export function getPoseTargets(key: string, t: number): PoseTargets {
  const breath = Math.sin(t * 1.4) * 0.015;
  const base: PoseTargets = {
    rShoulderZ: -0.13,
    rShoulderX: 0.02 + breath,
    rShoulderY: 0.05,
    rElbowX: -0.12,
    rWristX: 0,
    rWristY: HALF,
    rWristZ: 0,
    lShoulderZ: 0.13,
    lShoulderX: 0.02 + breath,
    lShoulderY: -0.05,
    lElbowX: -0.12,
    lWristX: 0,
    lWristY: -HALF,
    lWristZ: 0,
    headY: 0,
    headX: 0,
    browLift: 0,
    rFingers: [0.22, 0.25, 0.28, 0.3, 0.32],
    lFingers: [0.22, 0.25, 0.28, 0.3, 0.32],
  };

  const raised: PoseTargets = {
    ...base,
    rShoulderZ: -0.3,
    rShoulderX: -0.28,
    rElbowX: -2.45,
    rWristY: Math.PI,
  };

  switch (key) {
    case 'wave_hello': {
      const k = (1 - Math.cos(t * 2.6)) / 2;
      return {
        ...raised,
        rShoulderX: -0.72 + k * 0.22,
        rShoulderZ: -0.26 - k * 0.36,
        rShoulderY: 0.25 - k * 0.35,
        rElbowX: -2.28 + k * 0.36,
        rWristY: Math.PI * 0.92,
        rWristZ: -0.1 + k * 0.28,
        rFingers: [0.04, 0.02, 0.02, 0.02, 0.02],
        headY: -0.05,
        browLift: 0.008,
      };
    }
    case 'goodbye_wave':
      return {
        ...raised,
        rShoulderX: -0.38,
        rShoulderZ: -0.58,
        rElbowX: -1.85,
        rWristZ: Math.sin(t * 4.4) * 0.32,
        rFingers: [0.04, 0.02, 0.02, 0.02, 0.02],
        headY: -0.06,
      };
    case 'namaste_press': {
      const k = (1 - Math.cos(t * 2.1)) / 2;
      return {
        ...base,
        rShoulderX: -0.45,
        lShoulderX: -0.45,
        rShoulderZ: -0.44 + k * 0.26,
        lShoulderZ: 0.44 - k * 0.26,
        rShoulderY: 0.15 + k * 0.45,
        lShoulderY: -0.15 - k * 0.45,
        rElbowX: -1.35 - k * 0.3,
        lElbowX: -1.35 - k * 0.3,
        rWristY: HALF * (1 - k * 0.8),
        lWristY: -HALF * (1 - k * 0.8),
        rFingers: [0.04, 0.02, 0.02, 0.02, 0.02],
        lFingers: [0.04, 0.02, 0.02, 0.02, 0.02],
        headX: 0.12 * k,
      };
    }
    case 'good_morning': {
      const k = (1 - Math.cos(t * 2.0)) / 2;
      const spreadCurl = 0.45 * (1 - k) + 0.02;
      return {
        ...base,
        rShoulderX: -0.25 - k * 0.38,
        rShoulderZ: -0.18 - k * 0.38,
        rShoulderY: 0.55 - k * 0.55,
        rElbowX: -1.25 - k * 0.85,
        rWristY: HALF + k * HALF,
        rFingers: [spreadCurl, spreadCurl, spreadCurl, spreadCurl, spreadCurl],
        browLift: 0.008 * k,
      };
    }
    case 'thank_you': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      const mix = (from: number, to: number) => from + (to - from) * k;
      return {
        ...base,
        rShoulderX: mix(-0.63, -0.53),
        rShoulderY: mix(0.81, 0.55),
        rShoulderZ: mix(-0.08, -0.07),
        rElbowX: mix(-2.39, -2.15),
        rWristX: mix(-0.02, 0.71),
        rWristY: mix(0.46, 0.21),
        rWristZ: mix(-0.22, -0.44),
        rFingers: [0.02, 0.02, 0.02, 0.02, 0.02],
        headX: 0.08 * k,
      };
    }
    case 'please_chest': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      return {
        ...base,
        rShoulderX: -0.38 - k * 0.22,
        lShoulderX: -0.38 - k * 0.22,
        rShoulderZ: -0.28,
        lShoulderZ: 0.28,
        rElbowX: -1.55 + k * 0.42,
        lElbowX: -1.55 + k * 0.42,
        rWristY: 0.15,
        lWristY: -0.15,
        rFingers: [0.04, 0.03, 0.03, 0.03, 0.03],
        lFingers: [0.04, 0.03, 0.03, 0.03, 0.03],
        headX: 0.1 * k,
      };
    }
    case 'sorry_chest':
    case 'sorry_ears': {
      const tug = Math.abs(Math.sin(t * 2.6)) * 0.08;
      return {
        ...base,
        rShoulderX: -0.68,
        lShoulderX: -0.68,
        rShoulderZ: -0.44,
        lShoulderZ: 0.44,
        rShoulderY: 0.22,
        lShoulderY: -0.22,
        rElbowX: -2.28 + tug,
        lElbowX: -2.28 + tug,
        rFingers: [0.85, 0.9, 1.4, 1.45, 1.45],
        lFingers: [0.85, 0.9, 1.4, 1.45, 1.45],
        headX: 0.12 + tug * 0.5,
      };
    }
    case 'welcome_sweep': {
      const k = (1 - Math.cos(t * 2.0)) / 2;
      return {
        ...base,
        rShoulderX: -0.42 - k * 0.1,
        lShoulderX: -0.42 - k * 0.1,
        rShoulderZ: -0.78 + k * 0.48,
        lShoulderZ: 0.78 - k * 0.48,
        rShoulderY: -0.15 + k * 0.65,
        lShoulderY: 0.15 - k * 0.65,
        rElbowX: -1.15 - k * 0.35,
        lElbowX: -1.15 - k * 0.35,
        rWristY: 0.25,
        lWristY: -0.25,
        rFingers: [0.05, 0.03, 0.03, 0.03, 0.03],
        lFingers: [0.05, 0.03, 0.03, 0.03, 0.03],
        browLift: 0.01 * k,
      };
    }
    case 'excuse_chin': {
      const k = (1 - Math.cos(t * 2.3)) / 2;
      return {
        ...base,
        rShoulderX: -0.4 - k * 0.25,
        rShoulderZ: -0.22 + k * 0.1,
        rShoulderY: 0.45 + k * 0.25,
        rElbowX: -1.35 - k * 0.92,
        rWristY: HALF * 0.55,
        rFingers: [0.04, 0.02, 0.02, 0.02, 0.02],
        headX: 0.05 * k,
      };
    }
    case 'good_night': {
      const k = (1 - Math.cos(t * 1.9)) / 2;
      return {
        ...base,
        rShoulderX: -0.28 - k * 0.42,
        rShoulderZ: -0.18 - k * 0.22,
        rShoulderY: 0.52 - k * 0.22,
        rElbowX: -1.25 - k * 1.05,
        rWristY: HALF * (1 - k * 0.35),
        rFingers: [0.05, 0.03, 0.03, 0.03, 0.03],
        headX: 0.12 * k,
        headY: -0.12 * k,
      };
    }
    case 'hungry_slide': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      return {
        ...base,
        rShoulderX: -0.52 + k * 0.24,
        rShoulderZ: -0.18,
        rShoulderY: 0.65,
        rElbowX: -1.85 + k * 0.65,
        rWristY: 0.2,
        rFingers: [0.05, 0.03, 0.03, 0.03, 0.03],
        headX: 0.06,
      };
    }
    case 'sleep_face': {
      const k = (1 - Math.cos(t * 2.1)) / 2;
      const curl = 0.06 + k * 0.85;
      return {
        ...base,
        rShoulderX: -0.78 + k * 0.22,
        rShoulderZ: -0.16,
        rShoulderY: 0.45,
        rElbowX: -2.42 + k * 0.48,
        rWristY: 0.15,
        rFingers: [curl, curl, curl, curl, curl],
        headX: 0.12 * k,
      };
    }
    case 'hospital_cross': {
      const phase = (t * 0.8) % 2;
      const down = phase < 1 ? phase : 1;
      const across = phase >= 1 ? phase - 1 : 0;
      return {
        ...base,
        rShoulderX: -0.52,
        rShoulderZ: -0.1 + across * 0.18,
        rShoulderY: 0.62 + across * 0.22,
        rElbowX: -1.82 + down * 0.24,
        rWristY: HALF,
        rFingers: [1.2, 0.05, 0.05, 1.45, 1.45],
      };
    }
    case 'accident_crash': {
      const k = Math.pow((1 - Math.cos(t * 3.0)) / 2, 1.6);
      return {
        ...base,
        rShoulderX: -0.48,
        lShoulderX: -0.48,
        rShoulderZ: -0.62 + k * 0.44,
        lShoulderZ: 0.62 - k * 0.44,
        rShoulderY: 0.1 + k * 0.45,
        lShoulderY: -0.1 - k * 0.45,
        rElbowX: -1.28,
        lElbowX: -1.28,
        rFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
        lFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
      };
    }
    case 'fire_flames': {
      const wave = Math.sin(t * 2.8);
      const wiggle = Math.sin(t * 7.5);
      return {
        ...base,
        rShoulderX: -0.46 - (1 + wave) * 0.12,
        lShoulderX: -0.46 - (1 + wave) * 0.12,
        rShoulderZ: -0.34 + Math.cos(t * 3.4) * 0.08,
        lShoulderZ: 0.34 - Math.cos(t * 3.4) * 0.08,
        rElbowX: -1.25 - (1 + wave) * 0.38,
        lElbowX: -1.25 - (1 + wave) * 0.38,
        rWristY: Math.PI * 0.85,
        lWristY: -Math.PI * 0.85,
        rFingers: [0.1, 0.25 + wiggle * 0.2, 0.25 - wiggle * 0.2, 0.25 + wiggle * 0.2, 0.25 - wiggle * 0.2],
        lFingers: [0.1, 0.25 - wiggle * 0.2, 0.25 + wiggle * 0.2, 0.25 - wiggle * 0.2, 0.25 + wiggle * 0.2],
        browLift: 0.02,
      };
    }
    case 'home_roof': {
      const k = (1 - Math.cos(t * 2.0)) / 2;
      const slope = Math.min(1, k * 2);
      const drop = Math.max(0, (k - 0.5) * 2);
      return {
        ...base,
        rShoulderX: -0.62 + drop * 0.15,
        lShoulderX: -0.62 + drop * 0.15,
        rShoulderZ: -0.18 - slope * 0.28,
        lShoulderZ: 0.18 + slope * 0.28,
        rShoulderY: 0.45 - slope * 0.35,
        lShoulderY: -0.45 + slope * 0.35,
        rElbowX: -1.92 + drop * 0.55,
        lElbowX: -1.92 + drop * 0.55,
        rWristY: HALF * (1 - slope * 0.2),
        lWristY: -HALF * (1 - slope * 0.2),
        rFingers: [0.04, 0.03, 0.03, 0.03, 0.03],
        lFingers: [0.04, 0.03, 0.03, 0.03, 0.03],
      };
    }
    case 'happy_brush': {
      const k = (1 - Math.cos(t * 2.6)) / 2;
      return {
        ...base,
        rShoulderX: -0.35 - k * 0.2,
        lShoulderX: -0.35 - k * 0.2,
        rShoulderZ: -0.24,
        lShoulderZ: 0.24,
        rShoulderY: 0.55,
        lShoulderY: -0.55,
        rElbowX: -1.32 - k * 0.52,
        lElbowX: -1.32 - k * 0.52,
        rWristY: 0.2,
        lWristY: -0.2,
        rFingers: [0.04, 0.03, 0.03, 0.03, 0.03],
        lFingers: [0.04, 0.03, 0.03, 0.03, 0.03],
        browLift: 0.015 * k,
      };
    }
    case 'love_hug': {
      const k = (1 - Math.cos(t * 2.0)) / 2;
      return {
        ...base,
        rShoulderX: -0.35 - k * 0.25,
        lShoulderX: -0.35 - k * 0.25,
        rShoulderZ: -0.82 + k * 0.65,
        lShoulderZ: 0.82 - k * 0.65,
        rShoulderY: -0.15 + k * 0.92,
        lShoulderY: 0.15 - k * 0.92,
        rElbowX: -0.9 - k * 0.95,
        lElbowX: -0.9 - k * 0.95,
        rWristY: 0.4,
        lWristY: -0.4,
        rFingers: [0.08, 0.05, 0.05, 0.05, 0.05],
        lFingers: [0.08, 0.05, 0.05, 0.05, 0.05],
        headX: 0.08 * k,
      };
    }
    case 'point_self':
      return {
        ...base,
        rShoulderX: -0.13,
        rShoulderY: 0.79,
        rShoulderZ: -0.64,
        rElbowX: -1.95,
        rWristX: 0.9,
        rWristY: 3.2,
        rWristZ: 0.9,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
      };
    case 'point_forward':
      return {
        ...base,
        rShoulderZ: -0.18,
        rShoulderX: -0.85,
        rElbowX: -0.55,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
      };
    case 'nod_fist':
      return {
        ...base,
        rShoulderZ: -0.42,
        rShoulderX: -0.45,
        rElbowX: -1.25 + Math.sin(t * 3.6) * 0.2,
        rWristX: Math.sin(t * 3.6) * 0.3,
        rFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
        headX: Math.sin(t * 3.6) * 0.12,
      };
    case 'pinch_no':
    case 'no_wag':
      return {
        ...base,
        rShoulderZ: -0.42,
        rShoulderX: -0.48,
        rElbowX: -1.48,
        rWristY: Math.PI * 0.85,
        rWristZ: Math.sin(t * 4.5) * 0.34,
        rFingers: [1.2, 0.04, 1.45, 1.45, 1.45],
        headY: Math.sin(t * 3.5) * 0.18,
      };
    case 'pull_want':
      return {
        ...base,
        rShoulderZ: -0.42,
        lShoulderZ: 0.42,
        rShoulderX: -0.55,
        lShoulderX: -0.55,
        rElbowX: -1.05 + Math.sin(t * 2.3) * 0.3,
        lElbowX: -1.05 + Math.sin(t * 2.3) * 0.3,
        rWristY: -0.5,
        lWristY: 0.5,
        rFingers: [0.45, 0.65, 0.65, 0.65, 0.65],
        lFingers: [0.45, 0.65, 0.65, 0.65, 0.65],
      };
    case 'hook_need':
      return {
        ...base,
        rShoulderZ: -0.45,
        rShoulderX: -0.45,
        rElbowX: -1.1 - Math.abs(Math.sin(t * 2.5)) * 0.3,
        rFingers: [1.2, 0.75, 1.45, 1.45, 1.45],
      };
    case 'water_chin':
      return {
        ...base,
        rShoulderX: -0.84,
        rShoulderY: 0.95,
        rShoulderZ: -0.1,
        rWristX: 0.8,
        rWristY: 2.04,
        rWristZ: 0.13,
        rFingers: [1.2, 0.05, 0.05, 0.05, 1.45],
        rElbowX: -2.12 + Math.sin(t * 3) * 0.07,
      };
    case 'eat_mouth':
      return {
        ...base,
        rShoulderX: -0.79,
        rShoulderY: 0.66,
        rShoulderZ: -0.07,
        rWristX: -0.15,
        rWristY: 0.66,
        rWristZ: -0.13,
        rFingers: [0.9, 0.9, 0.9, 0.9, 0.9],
        rElbowX: -2.22 + Math.sin(t * 3.2) * 0.12,
      };
    case 'help_lift':
      return {
        ...base,
        rShoulderZ: -0.25,
        lShoulderZ: 0.25,
        rShoulderX: -0.55,
        lShoulderX: -0.55,
        rShoulderY: 0.38,
        lShoulderY: -0.38,
        rElbowX: -1.2 + Math.sin(t * 2.4) * 0.25,
        lElbowX: -1.2 + Math.sin(t * 2.4) * 0.25,
        lWristY: 0.8,
        rFingers: [0.08, 1.45, 1.45, 1.45, 1.45],
        lFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
      };
    case 'doctor_pulse':
      return {
        ...base,
        lShoulderZ: 0.3,
        lShoulderX: -0.45,
        lShoulderY: -0.45,
        lElbowX: -1.25,
        rShoulderZ: -0.35,
        rShoulderX: -0.48,
        rShoulderY: 0.45,
        rElbowX: -1.25 + Math.sin(t * 3.6) * 0.16,
        rFingers: [1.2, 0.05, 0.05, 1.45, 1.45],
        lFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
      };
    case 'pain_twist':
      return {
        ...base,
        rShoulderZ: -0.38,
        lShoulderZ: 0.38,
        rShoulderX: -0.48,
        lShoulderX: -0.48,
        rElbowX: -1.3,
        lElbowX: -1.3,
        rWristZ: Math.sin(t * 3.6) * 0.35,
        lWristZ: -Math.sin(t * 3.6) * 0.35,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        lFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        headX: 0.08,
      };
    case 'family_circle': {
      const sweep = Math.sin(t * 2.2);
      return {
        ...base,
        rShoulderX: -0.5,
        lShoulderX: -0.5,
        rShoulderZ: -0.32 - (1 + sweep) * 0.14,
        lShoulderZ: 0.32 + (1 + sweep) * 0.14,
        rShoulderY: 0.35 - sweep * 0.25,
        lShoulderY: -0.35 + sweep * 0.25,
        rElbowX: -1.25,
        lElbowX: -1.25,
        rWristY: HALF * 0.7,
        lWristY: -HALF * 0.7,
        rFingers: [0.35, 0.35, 0.35, 0.35, 0.35],
        lFingers: [0.35, 0.35, 0.35, 0.35, 0.35],
      };
    }
    case 'deaf_ear': {
      const tap = Math.sin(t * 2.8);
      return {
        ...base,
        rShoulderX: -0.68,
        rShoulderZ: -0.42,
        rShoulderY: 0.22 + (1 + tap) * 0.16,
        rElbowX: -2.22 + tap * 0.14,
        rWristY: HALF * 0.65,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        headY: -0.1,
      };
    }
    case 'write_palm':
      return {
        ...base,
        lShoulderX: -0.52,
        lShoulderZ: 0.28,
        lShoulderY: -0.38,
        lElbowX: -1.35,
        lWristY: -HALF * 0.2,
        lFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
        rShoulderX: -0.56,
        rShoulderZ: -0.22 + Math.sin(t * 3.4) * 0.08,
        rShoulderY: 0.45,
        rElbowX: -1.28 + Math.sin(t * 6.8) * 0.06,
        rWristY: Math.PI * 0.75,
        rFingers: [0.85, 0.75, 1.35, 1.45, 1.45],
        headX: 0.06,
      };
    case 'medicine_palm':
      return {
        ...base,
        lShoulderX: -0.5,
        lShoulderZ: 0.26,
        lShoulderY: -0.42,
        lElbowX: -1.32,
        lWristY: -0.2,
        lFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
        rShoulderX: -0.54,
        rShoulderZ: -0.24 + Math.cos(t * 3.4) * 0.07,
        rShoulderY: 0.48,
        rElbowX: -1.32 + Math.sin(t * 3.4) * 0.07,
        rWristY: Math.PI * 0.85,
        rFingers: [1.1, 0.65, 0.35, 1.45, 1.45],
        headX: 0.05,
      };
    case 'lost_search':
      return {
        ...base,
        rShoulderX: -0.48,
        lShoulderX: -0.48,
        rShoulderZ: -0.52,
        lShoulderZ: 0.52,
        rElbowX: -1.05,
        lElbowX: -1.05,
        rWristY: 0.15 + Math.sin(t * 2.2) * 0.25,
        lWristY: -0.15 - Math.sin(t * 2.2) * 0.25,
        rFingers: [0.1, 0.1, 0.1, 0.1, 0.1],
        lFingers: [0.1, 0.1, 0.1, 0.1, 0.1],
        headY: Math.sin(t * 2.2) * 0.22,
        browLift: 0.025,
      };
    case 'emergency_shake':
      return {
        ...raised,
        rWristZ: Math.sin(t * 4.8) * 0.32,
        rFingers: [1.25, 0.06, 1.45, 1.45, 1.45],
      };
    case 'name_tap':
      return {
        ...base,
        rShoulderZ: -0.28,
        lShoulderZ: 0.28,
        rShoulderX: -0.5,
        lShoulderX: -0.5,
        rElbowX: -1.3 + Math.sin(t * 3.4) * 0.16,
        lElbowX: -1.3,
        rFingers: [1.15, 0.05, 0.05, 1.45, 1.45],
        lFingers: [1.15, 0.05, 0.05, 1.45, 1.45],
      };
    case 'bathroom_shake':
      return {
        ...raised,
        rWristZ: Math.sin(t * 5.2) * 0.28,
        rFingers: [0.9, 1.35, 1.45, 1.45, 1.45],
        browLift: 0.015,
      };
    case 'learn_forehead':
    case 'student_learn': {
      const k = (1 - Math.cos(t * 2.1)) / 2;
      const curl = 0.45 * (1 - k) + 0.12 * k;
      return {
        ...base,
        lShoulderX: -0.45,
        lShoulderZ: 0.25,
        lShoulderY: -0.42,
        lElbowX: -1.25,
        lWristY: -0.15,
        lFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        rShoulderX: -0.52 - k * 0.28,
        rShoulderZ: -0.2,
        rShoulderY: 0.55 + k * 0.12,
        rElbowX: -1.35 - k * 0.92,
        rWristY: 0.25,
        rFingers: [curl, curl, curl, curl, curl],
      };
    }
    case 'brother_touch': {
      const k = (1 - Math.cos(t * 2.3)) / 2;
      return {
        ...base,
        rShoulderX: -0.48,
        lShoulderX: -0.48,
        rShoulderZ: -0.46 + k * 0.28,
        lShoulderZ: 0.46 - k * 0.28,
        rShoulderY: 0.22 + k * 0.42,
        lShoulderY: -0.22 - k * 0.42,
        rElbowX: -1.25 - k * 0.15,
        lElbowX: -1.25 - k * 0.15,
        rWristY: HALF,
        lWristY: -HALF,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        lFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
      };
    }
    case 'sister_nose': {
      const k = (1 - Math.cos(t * 2.0)) / 2;
      const firstHalf = Math.min(1, k * 2);
      const secondHalf = Math.max(0, (k - 0.5) * 2);
      return {
        ...base,
        lShoulderX: -0.46 * secondHalf,
        lShoulderZ: 0.42 - secondHalf * 0.22,
        lShoulderY: -0.55 * secondHalf,
        lElbowX: -1.35 * secondHalf,
        lFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        rShoulderX: -0.78 + secondHalf * 0.3,
        rShoulderZ: -0.18 - secondHalf * 0.04,
        rShoulderY: 0.55 + secondHalf * 0.1,
        rElbowX: -2.28 + secondHalf * 0.92,
        rWristY: HALF * 0.7,
        rFingers: [0.85 * (1 - firstHalf) + 1.2 * secondHalf, 0.85 * (1 - firstHalf) + 0.05 * secondHalf, 1.45, 1.45, 1.45],
      };
    }
    case 'teacher_temples': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      const curl = 0.88 * (1 - k * 0.2);
      return {
        ...base,
        rShoulderX: -0.72 + k * 0.18,
        lShoulderX: -0.72 + k * 0.18,
        rShoulderZ: -0.34 - k * 0.26,
        lShoulderZ: 0.34 + k * 0.26,
        rShoulderY: 0.25 - k * 0.25,
        lShoulderY: -0.25 + k * 0.25,
        rElbowX: -2.25 + k * 0.78,
        lElbowX: -2.25 + k * 0.78,
        rFingers: [curl, curl, curl, curl, curl],
        lFingers: [curl, curl, curl, curl, curl],
        browLift: 0.01 * k,
      };
    }
    case 'baby_cradle': {
      const sway = Math.sin(t * 2.6) * 0.18;
      return {
        ...base,
        rShoulderX: -0.45,
        lShoulderX: -0.45,
        rShoulderZ: -0.15,
        lShoulderZ: 0.15,
        rShoulderY: 0.72 + sway,
        lShoulderY: -0.72 + sway,
        rElbowX: -1.45,
        lElbowX: -1.45,
        rWristY: 0.15,
        lWristY: -0.15,
        rFingers: [0.1, 0.1, 0.1, 0.1, 0.1],
        lFingers: [0.1, 0.1, 0.1, 0.1, 0.1],
        headY: sway * 0.45,
        headX: 0.08,
      };
    }
    case 'people_circle': {
      const s = Math.sin(t * 3.0);
      const c = Math.cos(t * 3.0);
      return {
        ...base,
        rShoulderX: -0.48 + s * 0.12,
        lShoulderX: -0.48 - s * 0.12,
        rShoulderZ: -0.28 + c * 0.08,
        lShoulderZ: 0.28 - c * 0.08,
        rShoulderY: 0.22,
        lShoulderY: -0.22,
        rElbowX: -1.15 + c * 0.15,
        lElbowX: -1.15 - c * 0.15,
        rWristX: 1.05,
        lWristX: 1.05,
        rFingers: [1.2, 0.05, 0.05, 1.45, 1.45],
        lFingers: [1.2, 0.05, 0.05, 1.45, 1.45],
      };
    }
    case 'today_drop': {
      const k = Math.pow((1 - Math.cos(t * 2.6)) / 2, 1.4);
      return {
        ...base,
        rShoulderX: -0.48 + k * 0.18,
        lShoulderX: -0.48 + k * 0.18,
        rShoulderZ: -0.28,
        lShoulderZ: 0.28,
        rElbowX: -1.45 + k * 0.55,
        lElbowX: -1.45 + k * 0.55,
        rWristY: -0.25,
        lWristY: 0.25,
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        lFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
      };
    }
    case 'tomorrow_arc': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      return {
        ...base,
        rShoulderX: -0.72 + k * 0.22,
        rShoulderZ: -0.24 - k * 0.14,
        rShoulderY: 0.35 - k * 0.25,
        rElbowX: -2.28 + k * 0.95,
        rWristY: HALF,
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
      };
    }
    case 'yesterday_back': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      return {
        ...base,
        rShoulderX: -0.45 + k * 0.55,
        rShoulderZ: -0.35,
        rShoulderY: -0.15 - k * 0.25,
        rElbowX: -1.75 - k * 0.45,
        rWristY: HALF,
        rFingers: [0.05, 1.45, 1.45, 1.45, 1.45],
        headY: -0.08 * k,
      };
    }
    case 'night_set': {
      const k = (1 - Math.cos(t * 2.0)) / 2;
      return {
        ...base,
        lShoulderX: -0.46,
        lShoulderZ: 0.22,
        lShoulderY: -0.62,
        lElbowX: -1.35,
        lWristY: -HALF,
        lFingers: [0.1, 0.08, 0.08, 0.08, 0.08],
        rShoulderX: -0.58 + k * 0.25,
        rShoulderZ: -0.22 + k * 0.14,
        rShoulderY: 0.38 + k * 0.22,
        rElbowX: -1.75 + k * 0.65,
        rWristX: 0.4 * k,
        rFingers: [0.25, 0.3, 0.3, 0.3, 0.3],
      };
    }
    case 'time_wrist': {
      const tap = Math.abs(Math.sin(t * 3.8)) * 0.18;
      return {
        ...base,
        lShoulderX: -0.48,
        lShoulderZ: 0.24,
        lShoulderY: -0.52,
        lElbowX: -1.35,
        lWristY: -Math.PI * 0.78,
        lFingers: [0.15, 0.15, 0.15, 0.15, 0.15],
        rShoulderX: -0.52,
        rShoulderZ: -0.2,
        rShoulderY: 0.56,
        rElbowX: -1.48 + tap,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        headX: 0.1,
      };
    }
    case 'late_sweep': {
      const k = (1 - Math.cos(t * 2.3)) / 2;
      return {
        ...base,
        rShoulderX: 0.02 + k * 0.48,
        rShoulderZ: -0.2 - k * 0.12,
        rShoulderY: 0.18 - k * 0.25,
        rElbowX: -0.45 + k * 0.25,
        rWristY: HALF,
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
      };
    }
    case 'why_temple': {
      const k = (1 - Math.cos(t * 2.1)) / 2;
      return {
        ...base,
        rShoulderX: -0.78 + k * 0.3,
        rShoulderZ: -0.22 - k * 0.12,
        rShoulderY: 0.42 - k * 0.2,
        rElbowX: -2.3 + k * 1.05,
        rWristY: HALF * (1 + k * 0.3),
        rFingers: [
          0.08 * k + 0.2 * (1 - k),
          0.1 * (1 - k) + 1.45 * k,
          0.1 * (1 - k) + 1.45 * k,
          0.1 * (1 - k) + 1.45 * k,
          0.08 * k + 0.2 * (1 - k),
        ],
        browLift: -0.022,
        headX: -0.05,
      };
    }
    case 'when_circle': {
      const s = Math.sin(t * 3.8);
      const c = Math.cos(t * 3.8);
      return {
        ...base,
        lShoulderX: -0.48,
        lShoulderZ: 0.22,
        lShoulderY: -0.42,
        lElbowX: -1.45,
        lFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        rShoulderX: -0.5 + s * 0.08,
        rShoulderZ: -0.24 + c * 0.1,
        rShoulderY: 0.46 + c * 0.1,
        rElbowX: -1.48 + s * 0.1,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        browLift: -0.018,
      };
    }
    case 'how_many_flick': {
      const k = Math.pow((1 - Math.cos(t * 2.6)) / 2, 1.3);
      const curl = 1.42 * (1 - k) + 0.02;
      return {
        ...base,
        rShoulderX: -0.45 - k * 0.18,
        lShoulderX: -0.45 - k * 0.18,
        rShoulderZ: -0.26 - k * 0.24,
        lShoulderZ: 0.26 + k * 0.24,
        rElbowX: -1.35 - k * 0.28,
        lElbowX: -1.35 - k * 0.28,
        rWristY: -0.25,
        lWristY: 0.25,
        rFingers: [curl, curl, curl, curl, curl],
        lFingers: [curl, curl, curl, curl, curl],
        browLift: -0.02,
      };
    }
    case 'we_shoulder': {
      const k = (1 - Math.cos(t * 2.0)) / 2;
      return {
        ...base,
        rShoulderX: -0.58,
        rShoulderZ: -0.22 + k * 0.48,
        rShoulderY: 0.12 + k * 0.85,
        rElbowX: -1.98 + Math.sin(k * Math.PI) * 0.35,
        rWristY: Math.PI * 0.85,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
      };
    }
    case 'stand_palm': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      return {
        ...base,
        lShoulderX: -0.48,
        lShoulderZ: 0.25,
        lShoulderY: -0.42,
        lElbowX: -1.28,
        lWristY: -0.2,
        lFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        rShoulderX: -0.56 + k * 0.12,
        rShoulderZ: -0.22,
        rShoulderY: 0.45,
        rElbowX: -1.52 + k * 0.28,
        rWristX: 1.05,
        rFingers: [1.2, 0.05, 0.05, 1.45, 1.45],
      };
    }
    case 'walk_hands': {
      const s = Math.sin(t * 4.0);
      return {
        ...base,
        rShoulderX: -0.35 + s * 0.14,
        lShoulderX: -0.35 - s * 0.14,
        rShoulderZ: -0.22,
        lShoulderZ: 0.22,
        rElbowX: -1.15 - Math.max(0, s) * 0.2,
        lElbowX: -1.15 - Math.max(0, -s) * 0.2,
        rWristY: Math.PI * 0.85,
        lWristY: -Math.PI * 0.85,
        rFingers: [0.08, 0.06, 0.06, 0.06, 0.06],
        lFingers: [0.08, 0.06, 0.06, 0.06, 0.06],
      };
    }
    case 'run_fists': {
      const s = Math.sin(t * 5.8);
      const c = Math.cos(t * 5.8);
      return {
        ...base,
        rShoulderX: -0.2 + s * 0.28,
        lShoulderX: -0.2 - s * 0.28,
        rShoulderZ: -0.24,
        lShoulderZ: 0.24,
        rElbowX: -1.55 + c * 0.22,
        lElbowX: -1.55 - c * 0.22,
        rFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
        lFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
      };
    }
    case 'read_palm': {
      const k = (1 - Math.cos(t * 2.0)) / 2;
      const zig = Math.sin(t * 6.4) * 0.1;
      return {
        ...base,
        lShoulderX: -0.5,
        lShoulderZ: 0.25,
        lShoulderY: -0.45,
        lElbowX: -1.38,
        lWristY: -HALF * 0.65,
        lFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        rShoulderX: -0.58 + k * 0.18,
        rShoulderZ: -0.2 + zig,
        rShoulderY: 0.48 + zig,
        rElbowX: -1.52 + k * 0.35,
        rFingers: [1.2, 0.05, 0.05, 1.45, 1.45],
        headX: 0.1,
      };
    }
    case 'listen_ear': {
      const k = (1 - Math.cos(t * 2.1)) / 2;
      return {
        ...base,
        rShoulderX: -0.45 - k * 0.32,
        rShoulderZ: -0.22 - k * 0.22,
        rShoulderY: 0.35 - k * 0.2,
        rElbowX: -1.35 - k * 0.98,
        rWristY: HALF * 0.6,
        rFingers: [0.35, 0.35, 0.35, 0.35, 0.35],
        headY: -0.14 * k,
        headX: 0.08 * k,
      };
    }
    case 'see_eyes': {
      const k = (1 - Math.cos(t * 2.3)) / 2;
      return {
        ...base,
        rShoulderX: -0.78 + k * 0.18,
        rShoulderZ: -0.16,
        rShoulderY: 0.38 - k * 0.32,
        rElbowX: -2.25 + k * 0.95,
        rWristY: Math.PI * 0.75,
        rFingers: [1.2, 0.05, 0.05, 1.45, 1.45],
      };
    }
    case 'speak_mouth': {
      const k = (1 - Math.cos(t * 3.2)) / 2;
      return {
        ...base,
        rShoulderX: -0.68 + k * 0.12,
        rShoulderZ: -0.16,
        rShoulderY: 0.45 - k * 0.22,
        rElbowX: -2.18 + k * 0.55,
        rWristY: HALF,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
      };
    }
    case 'give_offer': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      return {
        ...base,
        rShoulderX: -0.45 - k * 0.28,
        lShoulderX: -0.45 - k * 0.28,
        rShoulderZ: -0.26,
        lShoulderZ: 0.26,
        rElbowX: -1.45 + k * 0.75,
        lElbowX: -1.45 + k * 0.75,
        rWristY: -0.2,
        lWristY: 0.2,
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        lFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
      };
    }
    case 'take_pull': {
      const k = (1 - Math.cos(t * 2.4)) / 2;
      const curl = 0.08 * (1 - k) + 1.42 * k;
      return {
        ...base,
        rShoulderX: -0.52 + k * 0.12,
        lShoulderX: -0.52 + k * 0.12,
        rShoulderZ: -0.62 + k * 0.36,
        lShoulderZ: 0.62 - k * 0.36,
        rShoulderY: -0.1 + k * 0.45,
        lShoulderY: 0.1 - k * 0.45,
        rElbowX: -0.85 - k * 0.78,
        lElbowX: -0.85 - k * 0.78,
        rFingers: [curl, curl, curl, curl, curl],
        lFingers: [curl, curl, curl, curl, curl],
      };
    }
    case 'open_doors': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      return {
        ...base,
        rShoulderX: -0.48,
        lShoulderX: -0.48,
        rShoulderZ: -0.16 - k * 0.48,
        lShoulderZ: 0.16 + k * 0.48,
        rShoulderY: 0.42 - k * 0.55,
        lShoulderY: -0.42 + k * 0.55,
        rElbowX: -1.35 + k * 0.22,
        lElbowX: -1.35 + k * 0.22,
        rWristY: HALF,
        lWristY: -HALF,
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        lFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
      };
    }
    case 'close_doors': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      return {
        ...base,
        rShoulderX: -0.48,
        lShoulderX: -0.48,
        rShoulderZ: -0.64 + k * 0.48,
        lShoulderZ: 0.64 - k * 0.48,
        rShoulderY: -0.12 + k * 0.54,
        lShoulderY: 0.12 - k * 0.54,
        rElbowX: -1.12 - k * 0.22,
        lElbowX: -1.12 - k * 0.22,
        rWristY: HALF,
        lWristY: -HALF,
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        lFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
      };
    }
    case 'big_apart': {
      const k = (1 - Math.cos(t * 2.0)) / 2;
      return {
        ...base,
        rShoulderX: -0.48,
        lShoulderX: -0.48,
        rShoulderZ: -0.22 - k * 0.52,
        lShoulderZ: 0.22 + k * 0.52,
        rElbowX: -1.25 + k * 0.2,
        lElbowX: -1.25 + k * 0.2,
        rWristY: HALF,
        lWristY: -HALF,
        rFingers: [0.4, 0.5, 0.5, 0.5, 0.5],
        lFingers: [0.4, 0.5, 0.5, 0.5, 0.5],
        browLift: 0.015 * k,
      };
    }
    case 'small_close': {
      const k = (1 - Math.cos(t * 2.1)) / 2;
      return {
        ...base,
        rShoulderX: -0.48,
        lShoulderX: -0.48,
        rShoulderZ: -0.52 + k * 0.34,
        lShoulderZ: 0.52 - k * 0.34,
        rShoulderY: 0.12 + k * 0.28,
        lShoulderY: -0.12 - k * 0.28,
        rElbowX: -1.28,
        lElbowX: -1.28,
        rWristY: HALF,
        lWristY: -HALF,
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        lFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
      };
    }
    case 'hot_mouth': {
      const k = Math.pow((1 - Math.cos(t * 2.8)) / 2, 1.4);
      const curl = 0.85 * (1 - k) + 0.04 * k;
      return {
        ...base,
        rShoulderX: -0.72 + k * 0.24,
        rShoulderZ: -0.16 - k * 0.26,
        rShoulderY: 0.48 - k * 0.35,
        rElbowX: -2.2 + k * 0.92,
        rWristX: 0.4 * k,
        rFingers: [curl, curl, curl, curl, curl],
      };
    }
    case 'cold_shiver': {
      const shiver = Math.sin(t * 14) * 0.06;
      return {
        ...base,
        rShoulderX: -0.42,
        lShoulderX: -0.42,
        rShoulderZ: -0.18 + shiver,
        lShoulderZ: 0.18 - shiver,
        rShoulderY: 0.52,
        lShoulderY: -0.52,
        rElbowX: -1.68,
        lElbowX: -1.68,
        rFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
        lFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
        headX: 0.1,
        browLift: -0.015,
      };
    }
    case 'bad_chin': {
      const k = (1 - Math.cos(t * 2.4)) / 2;
      return {
        ...base,
        rShoulderX: -0.72 + k * 0.24,
        rShoulderZ: -0.14 - k * 0.18,
        rShoulderY: 0.55 - k * 0.35,
        rElbowX: -2.18 + k * 0.88,
        rWristX: 0.95 * k,
        rWristY: Math.PI * (1 - k * 0.5),
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        headX: 0.08 * k,
        browLift: -0.018,
      };
    }
    case 'tea_stir': {
      const s = Math.sin(t * 4.2);
      const c = Math.cos(t * 4.2);
      return {
        ...base,
        lShoulderX: -0.46,
        lShoulderZ: 0.24,
        lShoulderY: -0.42,
        lElbowX: -1.25,
        lWristY: -0.25,
        lFingers: [0.45, 0.55, 0.55, 0.55, 0.55],
        rShoulderX: -0.52 + s * 0.05,
        rShoulderZ: -0.22 + c * 0.06,
        rShoulderY: 0.45 + c * 0.06,
        rElbowX: -1.42,
        rFingers: [0.85, 0.85, 1.35, 1.35, 1.35],
      };
    }
    case 'milk_squeeze': {
      const rPhase = Math.max(0, Math.sin(t * 3.8));
      const lPhase = Math.max(0, -Math.sin(t * 3.8));
      const rCurl = 0.12 + rPhase * 1.3;
      const lCurl = 0.12 + lPhase * 1.3;
      return {
        ...base,
        rShoulderX: -0.48 + rPhase * 0.08,
        lShoulderX: -0.48 + lPhase * 0.08,
        rShoulderZ: -0.26,
        lShoulderZ: 0.26,
        rElbowX: -1.28 + rPhase * 0.22,
        lElbowX: -1.28 + lPhase * 0.22,
        rFingers: [rCurl, rCurl, rCurl, rCurl, rCurl],
        lFingers: [lCurl, lCurl, lCurl, lCurl, lCurl],
      };
    }
    case 'fruit_cheek': {
      return {
        ...base,
        rShoulderX: -0.74,
        rShoulderZ: -0.22,
        rShoulderY: 0.32,
        rElbowX: -2.28,
        rWristZ: Math.sin(t * 4.2) * 0.26,
        rFingers: [0.85, 0.9, 0.05, 0.05, 0.05],
      };
    }
    case 'buy_hand': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      return {
        ...base,
        lShoulderX: -0.46,
        lShoulderZ: 0.24,
        lShoulderY: -0.4,
        lElbowX: -1.25,
        lWristY: -0.2,
        lFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        rShoulderX: -0.52 - k * 0.18,
        rShoulderZ: -0.22,
        rShoulderY: 0.42 - k * 0.25,
        rElbowX: -1.35 + k * 0.62,
        rWristY: -0.25,
        rFingers: [0.15, 0.15, 0.15, 0.15, 0.15],
      };
    }
    case 'key_turn': {
      return {
        ...base,
        lShoulderX: -0.48,
        lShoulderZ: 0.24,
        lShoulderY: -0.45,
        lElbowX: -1.32,
        lWristY: -HALF * 0.7,
        lFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        rShoulderX: -0.52,
        rShoulderZ: -0.2,
        rShoulderY: 0.46,
        rElbowX: -1.32,
        rWristZ: Math.sin(t * 4.5) * 0.35,
        rFingers: [1.2, 0.75, 1.45, 1.45, 1.45],
      };
    }
    case 'clothes_brush': {
      const k = (1 - Math.cos(t * 3.0)) / 2;
      return {
        ...base,
        rShoulderX: -0.46 + k * 0.24,
        lShoulderX: -0.46 + k * 0.24,
        rShoulderZ: -0.24,
        lShoulderZ: 0.24,
        rShoulderY: 0.48,
        lShoulderY: -0.48,
        rElbowX: -1.78 + k * 0.58,
        lElbowX: -1.78 + k * 0.58,
        rWristY: 0.2,
        lWristY: -0.2,
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        lFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
      };
    }
    case 'train_slide': {
      const s = Math.sin(t * 4.8) * 0.16;
      return {
        ...base,
        lShoulderX: -0.48,
        lShoulderZ: 0.24,
        lShoulderY: -0.44,
        lElbowX: -1.28,
        lFingers: [1.2, 0.05, 0.05, 1.45, 1.45],
        rShoulderX: -0.52 + s * 0.4,
        rShoulderZ: -0.22 - s * 0.3,
        rShoulderY: 0.44,
        rElbowX: -1.32 + s,
        rFingers: [1.2, 0.05, 0.05, 1.45, 1.45],
      };
    }
    case 'airplane_ily': {
      const k = (1 - Math.cos(t * 1.9)) / 2;
      return {
        ...base,
        rShoulderX: -0.55 - k * 0.35,
        rShoulderZ: -0.35 - k * 0.15,
        rShoulderY: 0.15 - k * 0.25,
        rElbowX: -1.75 + k * 0.85,
        rWristY: HALF,
        rFingers: [0.05, 0.05, 1.45, 1.45, 0.05],
      };
    }
    case 'road_forward': {
      const k = (1 - Math.cos(t * 2.0)) / 2;
      return {
        ...base,
        rShoulderX: -0.48 - k * 0.26,
        lShoulderX: -0.48 - k * 0.26,
        rShoulderZ: -0.2 - k * 0.06,
        lShoulderZ: 0.2 + k * 0.06,
        rElbowX: -1.45 + k * 0.72,
        lElbowX: -1.45 + k * 0.72,
        rWristY: HALF,
        lWristY: -HALF,
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
        lFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
      };
    }
    case 'left_point': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      return {
        ...base,
        rShoulderX: -0.48,
        rShoulderZ: -0.25 + k * 0.22,
        rShoulderY: 0.25 + k * 0.55,
        rElbowX: -1.25 + k * 0.45,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        headY: 0.12 * k,
      };
    }
    case 'right_point': {
      const k = (1 - Math.cos(t * 2.2)) / 2;
      return {
        ...base,
        rShoulderX: -0.48,
        rShoulderZ: -0.28 - k * 0.55,
        rShoulderY: 0.1 - k * 0.35,
        rElbowX: -1.25 + k * 0.55,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        headY: -0.12 * k,
      };
    }
    case 'tired_slump': {
      const k = (1 - Math.cos(t * 1.8)) / 2;
      return {
        ...base,
        rShoulderX: -0.42 + k * 0.32,
        lShoulderX: -0.42 + k * 0.32,
        rShoulderZ: -0.24,
        lShoulderZ: 0.24,
        rShoulderY: 0.55,
        lShoulderY: -0.55,
        rElbowX: -1.85 + k * 0.65,
        lElbowX: -1.85 + k * 0.65,
        rWristY: 0.2,
        lWristY: -0.2,
        rFingers: [0.08, 0.06, 0.06, 0.06, 0.06],
        lFingers: [0.08, 0.06, 0.06, 0.06, 0.06],
        headX: 0.18 * k,
        browLift: -0.015,
      };
    }
    case 'angry_claws': {
      const k = Math.pow((1 - Math.cos(t * 2.8)) / 2, 1.2);
      const curl = 0.15 + k * 0.72;
      return {
        ...base,
        rShoulderX: -0.35 - k * 0.38,
        lShoulderX: -0.35 - k * 0.38,
        rShoulderZ: -0.24 - k * 0.14,
        lShoulderZ: 0.24 + k * 0.14,
        rShoulderY: 0.35,
        lShoulderY: -0.35,
        rElbowX: -1.15 - k * 0.85,
        lElbowX: -1.15 - k * 0.85,
        rFingers: [curl, curl, curl, curl, curl],
        lFingers: [curl, curl, curl, curl, curl],
        browLift: -0.032,
        headX: 0.06,
      };
    }
    case 'know_temple':
      return {
        ...base,
        rShoulderX: -0.82,
        rShoulderY: 0.55,
        rShoulderZ: -0.2,
        rElbowX: -2.35 + Math.sin(t * 2.8) * 0.1,
        rFingers: [0.05, 0.04, 0.04, 0.04, 0.04],
      };
    case 'what_palms':
      return {
        ...base,
        rShoulderZ: -0.58,
        lShoulderZ: 0.58,
        rShoulderX: -0.45,
        lShoulderX: -0.45,
        rElbowX: -1.05,
        lElbowX: -1.05,
        rWristZ: Math.sin(t * 3) * 0.22,
        lWristZ: -Math.sin(t * 3) * 0.22,
        rFingers: [0.1, 0.1, 0.1, 0.1, 0.1],
        lFingers: [0.1, 0.1, 0.1, 0.1, 0.1],
        headX: -0.06,
        browLift: 0.025,
      };
    case 'where_wave':
      return {
        ...base,
        rShoulderZ: -0.85,
        rShoulderX: -0.45,
        rElbowX: -1.05,
        rWristZ: Math.sin(t * 3.6) * 0.3,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
        browLift: 0.025,
      };
    case 'clap_school':
    case 'open_book':
      return {
        ...base,
        rShoulderZ: -0.22 - Math.abs(Math.sin(t * 2.5)) * 0.22,
        lShoulderZ: 0.22 + Math.abs(Math.sin(t * 2.5)) * 0.22,
        rShoulderX: -0.5,
        lShoulderX: -0.5,
        rElbowX: -1.25,
        lElbowX: -1.25,
        rFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
        lFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
      };
    case 'stop_chop':
      return {
        ...base,
        lShoulderZ: 0.28,
        lShoulderX: -0.5,
        lElbowX: -1.15,
        rShoulderZ: -0.32,
        rShoulderX: -0.5,
        rElbowX: -1.0 - Math.abs(Math.sin(t * 2.6)) * 0.35,
        rFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
        lFingers: [0.05, 0.05, 0.05, 0.05, 0.05],
      };
    case 'steer_bus':
      return {
        ...base,
        rShoulderZ: -0.38,
        lShoulderZ: 0.38,
        rShoulderX: -0.55,
        lShoulderX: -0.55,
        rElbowX: -1.05 + Math.sin(t * 2.2) * 0.18,
        lElbowX: -1.05 - Math.sin(t * 2.2) * 0.18,
        rFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
        lFingers: [1.3, 1.45, 1.45, 1.45, 1.45],
      };
    case 'num_0':
    case 'alpha_o':
      return {
        ...raised,
        rFingers: key === 'num_0' ? [0.85, 0.9, 1.35, 1.35, 1.35] : [0.85, 0.9, 0.05, 0.05, 0.05],
      };
    case 'num_1':
      return { ...raised, rFingers: [1.2, 0.05, 1.45, 1.45, 1.45] };
    case 'num_2':
      return { ...raised, rFingers: [1.2, 0.05, 0.05, 1.45, 1.45] };
    case 'num_3':
      return { ...raised, rFingers: [1.2, 0.05, 0.05, 0.05, 1.45] };
    case 'num_4':
      return { ...raised, rFingers: [1.2, 0.05, 0.05, 0.05, 0.05] };
    case 'num_5':
      return { ...raised, rFingers: [0.05, 0.05, 0.05, 0.05, 0.05] };
    case 'num_6':
      return { ...raised, rFingers: [1.2, 1.45, 1.45, 1.45, 0.05] };
    case 'num_7':
      return { ...raised, rFingers: [1.2, 0.7, 1.45, 1.45, 1.45] };
    case 'num_8':
      return { ...raised, rFingers: [0.05, 0.05, 0.05, 1.45, 1.45] };
    case 'num_9':
    case 'bad_thumb':
      return { ...base, rShoulderZ: -0.15, rShoulderX: -0.35, rElbowX: -1.5, rWristY: -HALF, rFingers: [0.08, 1.45, 1.45, 1.45, 1.45] };
    case 'num_10':
      return { ...raised, rWristZ: Math.sin(t * 4) * 0.22, rFingers: [0.05, 1.45, 1.45, 1.45, 1.45] };
    case 'good_thumb':
      return { ...base, rShoulderZ: -0.15, rShoulderX: -0.35, rElbowX: -1.5, rFingers: [0.05, 1.45, 1.45, 1.45, 1.45] };
    case 'alpha_a':
      return { ...raised, rFingers: [0.1, 1.45, 1.45, 1.45, 1.45] };
    case 'alpha_b':
      return { ...raised, rFingers: [1.25, 0.04, 0.04, 0.04, 0.04] };
    case 'alpha_c':
      return { ...raised, rWristY: HALF, rFingers: [0.45, 0.65, 0.65, 0.65, 0.65] };
    case 'alpha_d':
      return { ...raised, rFingers: [0.85, 0.05, 1.05, 1.05, 1.05] };
    case 'alpha_e':
      return { ...raised, rFingers: [1.2, 0.95, 0.95, 0.95, 0.95] };
    case 'alpha_f':
      return { ...raised, rFingers: [0.85, 0.95, 0.05, 0.05, 0.05] };
    case 'alpha_g':
      return { ...raised, rShoulderY: 0.45, rWristY: HALF, rFingers: [0.1, 0.05, 1.45, 1.45, 1.45] };
    case 'alpha_h':
      return { ...raised, rShoulderY: 0.45, rWristY: HALF, rFingers: [1.2, 0.05, 0.05, 1.45, 1.45] };
    case 'alpha_i':
      return { ...raised, rFingers: [1.2, 1.45, 1.45, 1.45, 0.05] };
    case 'alpha_j':
      return { ...raised, rWristZ: Math.sin(t * 2.8) * 0.35, rFingers: [1.2, 1.45, 1.45, 1.45, 0.05] };
    case 'alpha_k':
      return { ...raised, rFingers: [0.35, 0.05, 0.35, 1.45, 1.45] };
    case 'alpha_l':
      return { ...raised, rFingers: [0.05, 0.05, 1.45, 1.45, 1.45] };
    case 'alpha_m':
      return { ...raised, rFingers: [1.2, 1.3, 1.3, 1.3, 1.45] };
    case 'alpha_n':
      return { ...raised, rFingers: [1.2, 1.3, 1.3, 1.45, 1.45] };
    case 'alpha_p':
      return { ...raised, rWristX: 0.72, rWristY: 0.2, rFingers: [0.35, 0.05, 0.35, 1.45, 1.45] };
    case 'alpha_q':
      return { ...raised, rWristX: 0.72, rWristY: 0.2, rFingers: [0.1, 0.05, 1.45, 1.45, 1.45] };
    case 'alpha_r':
      return { ...raised, rFingers: [1.2, 0.08, 0.22, 1.45, 1.45] };
    case 'alpha_s':
      return { ...raised, rFingers: [1.35, 1.45, 1.45, 1.45, 1.45] };
    case 'alpha_t':
      return { ...raised, rFingers: [0.95, 1.38, 1.45, 1.45, 1.45] };
    case 'alpha_u':
    case 'alpha_v':
      return { ...raised, rFingers: [1.2, 0.05, 0.05, 1.45, 1.45] };
    case 'alpha_w':
      return { ...raised, rFingers: [1.2, 0.05, 0.05, 0.05, 1.45] };
    case 'alpha_x':
      return { ...raised, rWristY: Math.PI * 0.65, rFingers: [1.2, 0.85, 1.45, 1.45, 1.45] };
    case 'alpha_y':
      return { ...raised, rFingers: [0.05, 1.45, 1.45, 1.45, 0.05] };
    case 'alpha_z':
      return {
        ...raised,
        rShoulderZ: -0.3 + Math.sin(t * 3.2) * 0.1,
        rElbowX: -2.45 + Math.cos(t * 3.2) * 0.1,
        rFingers: [1.2, 0.05, 1.45, 1.45, 1.45],
      };
    case 'call_me': {
      const k = (1 - Math.cos(t * 2.1)) / 2;
      return {
        ...base,
        rShoulderX: -0.4 - k * 0.32,
        rShoulderZ: -0.25 - k * 0.16,
        rShoulderY: 0.25,
        rElbowX: -1.35 - k * 0.92,
        rWristY: Math.PI * 0.78,
        rFingers: [0.05, 1.45, 1.45, 1.45, 0.05],
        headY: -0.08 * k,
      };
    }
    case 'love_you':
      return { ...raised, rFingers: [0.05, 0.05, 1.45, 1.45, 0.05] };
    default:
      return {
        ...base,
        headY: Math.sin(t * 0.7) * 0.06,
      };
  }
}

const ANIMATED = new Set([
  'idle',
  'wave_hello',
  'goodbye_wave',
  'namaste_press',
  'good_morning',
  'thank_you',
  'please_chest',
  'sorry_chest',
  'sorry_ears',
  'welcome_sweep',
  'excuse_chin',
  'good_night',
  'hungry_slide',
  'sleep_face',
  'hospital_cross',
  'accident_crash',
  'fire_flames',
  'home_roof',
  'happy_brush',
  'love_hug',
  'point_self',
  'point_forward',
  'nod_fist',
  'pinch_no',
  'no_wag',
  'pull_want',
  'hook_need',
  'water_chin',
  'eat_mouth',
  'help_lift',
  'doctor_pulse',
  'pain_twist',
  'family_circle',
  'deaf_ear',
  'write_palm',
  'medicine_palm',
  'lost_search',
  'emergency_shake',
  'name_tap',
  'bathroom_shake',
  'learn_forehead',
  'student_learn',
  'brother_touch',
  'sister_nose',
  'teacher_temples',
  'baby_cradle',
  'people_circle',
  'today_drop',
  'tomorrow_arc',
  'yesterday_back',
  'night_set',
  'time_wrist',
  'late_sweep',
  'why_temple',
  'when_circle',
  'how_many_flick',
  'we_shoulder',
  'stand_palm',
  'walk_hands',
  'run_fists',
  'read_palm',
  'listen_ear',
  'see_eyes',
  'speak_mouth',
  'give_offer',
  'take_pull',
  'open_doors',
  'close_doors',
  'big_apart',
  'small_close',
  'hot_mouth',
  'cold_shiver',
  'bad_chin',
  'tea_stir',
  'milk_squeeze',
  'fruit_cheek',
  'buy_hand',
  'key_turn',
  'clothes_brush',
  'train_slide',
  'airplane_ily',
  'road_forward',
  'left_point',
  'right_point',
  'tired_slump',
  'angry_claws',
  'know_temple',
  'what_palms',
  'where_wave',
  'clap_school',
  'open_book',
  'stop_chop',
  'steer_bus',
  'num_0',
  'num_1',
  'num_2',
  'num_3',
  'num_4',
  'num_5',
  'num_6',
  'num_7',
  'num_8',
  'num_9',
  'num_10',
  'bad_thumb',
  'good_thumb',
  'alpha_a',
  'alpha_b',
  'alpha_c',
  'alpha_d',
  'alpha_e',
  'alpha_f',
  'alpha_g',
  'alpha_h',
  'alpha_i',
  'alpha_j',
  'alpha_k',
  'alpha_l',
  'alpha_m',
  'alpha_n',
  'alpha_o',
  'alpha_p',
  'alpha_q',
  'alpha_r',
  'alpha_s',
  'alpha_t',
  'alpha_u',
  'alpha_v',
  'alpha_w',
  'alpha_x',
  'alpha_y',
  'alpha_z',
  'call_me',
  'love_you',
]);

export function hasPose(key: string): boolean {
  return ANIMATED.has(key);
}
