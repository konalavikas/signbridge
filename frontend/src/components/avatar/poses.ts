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
      return {
        ...base,
        rShoulderX: -0.78,
        rShoulderY: 0.65,
        rShoulderZ: -0.15,
        rElbowX: -2.15 + Math.sin(t * 2.4) * 0.18,
        rFingers: [0.4 + Math.sin(t * 2.4) * 0.45, 0.35 + Math.sin(t * 2.4) * 0.65, 0.35 + Math.sin(t * 2.4) * 0.65, 0.35 + Math.sin(t * 2.4) * 0.65, 0.35 + Math.sin(t * 2.4) * 0.65],
      };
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
