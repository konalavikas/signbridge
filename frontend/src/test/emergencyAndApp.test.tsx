import { describe, expect, it } from 'vitest';
import { getMascotStateTargets, MASCOT_STATES } from '../components/avatar/mascotStates';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { EmergencyPage } from '../pages/EmergencyPage';
import { AboutPage } from '../pages/AboutPage';
import { DictionaryPage } from '../pages/DictionaryPage';
import { getPoseTargets, hasPose } from '../components/avatar/poses';
import { AiTutorPage } from '../pages/AiTutorPage';
import { LiveTranslatorPage } from '../pages/LiveTranslatorPage';
import { TwoWayConversationPage } from '../pages/TwoWayConversationPage';
import { getIslDriveFoldersForText } from '../data/islDriveLibrary';
import { AppLayout } from '../components/layout/AppLayout';
import { SignDemonstrationPlayer } from '../components/sign/SignDemonstrationPlayer';
import { HeroCalibration } from '../components/animations/HeroCalibration';
import { SectionTransition } from '../components/animations/SectionTransition';
import { GeometricLandmarkClassifier, RecognitionPipeline } from '../services/ai/signClassifier';
import {
  predictAlphabetFromFrame,
  predictIslAlphabetFromFrame,
  predictNumberFromFrame,
} from '../services/ai/alphabetClassifier';
import { ASL_DICTIONARY } from '../data/aslDictionary';

function makeBaseHand(cx = 0.5, cy = 0.6) {
  const h = Array.from({ length: 21 }, () => ({ x: cx, y: cy - 0.04, z: 0 }));
  h[0] = { x: cx, y: cy, z: 0 };
  h[9] = { x: cx, y: cy - 0.1, z: 0 };
  h[17] = { x: cx + 0.04, y: cy - 0.08, z: 0 };
  h[2] = { x: cx - 0.03, y: cy - 0.04, z: 0 };
  h[3] = { x: cx - 0.02, y: cy - 0.05, z: 0 };
  h[4] = { x: cx - 0.01, y: cy - 0.06, z: 0 };
  h[5] = { x: cx - 0.02, y: cy - 0.09, z: 0 };
  [6, 10, 14, 18].forEach((pip, idx) => {
    h[pip] = { x: cx - 0.02 + idx * 0.02, y: cy - 0.1, z: 0 };
  });
  [8, 12, 16, 20].forEach((tip, idx) => {
    h[tip] = { x: cx - 0.02 + idx * 0.02, y: cy - 0.05, z: 0 };
  });
  return h;
}

describe('EmergencyPage, ASL Recognition & Confidence Gating', () => {
  it('renders all 9 required emergency phrases without requiring camera', () => {
    render(
      <MemoryRouter>
        <EmergencyPage />
      </MemoryRouter>
    );
    expect(screen.getAllByText('I need help.').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('I need a doctor.')).toBeInTheDocument();
    expect(screen.getByText('I need water.')).toBeInTheDocument();
    expect(screen.getByText('I am in pain.')).toBeInTheDocument();
    expect(screen.getByText('Please contact my family.')).toBeInTheDocument();
    expect(screen.getByText('I cannot hear you.')).toBeInTheDocument();
    expect(screen.getByText('Please write your message.')).toBeInTheDocument();
    expect(screen.getByText('Please contact an interpreter.')).toBeInTheDocument();
    expect(screen.getByText('I am lost.')).toBeInTheDocument();
  });

  it('returns waiting_for_hands when no hands are detected', async () => {
    const pipeline = new RecognitionPipeline();
    const res = await pipeline.processFrame(null, 30, {
      confidenceThreshold: 0.72,
      unknownThreshold: 0.45,
      duplicateCooldownMs: 1400,
    });
    expect(res.status).toBe('waiting_for_hands');
    expect(res.acceptedGloss).toBeNull();
  });

  it('detects KNOW when index and middle fingers are held together near temple height', () => {
    const classifier = new GeometricLandmarkClassifier();
    const hand = makeBaseHand(0.5, 0.42);
    hand[9] = { x: 0.5, y: 0.33, z: 0 };
    hand[17] = { x: 0.53, y: 0.35, z: 0 };
    hand[3] = { x: 0.48, y: 0.36, z: 0 };
    hand[4] = { x: 0.51, y: 0.36, z: 0 };
    hand[6] = { x: 0.49, y: 0.3, z: 0 };
    hand[8] = { x: 0.49, y: 0.22, z: 0 };
    hand[10] = { x: 0.505, y: 0.3, z: 0 };
    hand[12] = { x: 0.505, y: 0.22, z: 0 };

    const preds = classifier.predictFromFrame({
      timestamp: 100,
      rightHand: hand,
      handedness: ['Right'],
      lightingScore: 80,
    });
    expect(preds[0].gloss).toBe('KNOW');
  });

  it('includes all one-handed ASL A-Z letters and 0-10 numbers in ASL_DICTIONARY', () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    for (const ch of letters) {
      const entry = ASL_DICTIONARY.find(
        (item) =>
          item.category === 'alphabets' &&
          (item.gloss === ch || item.gloss === `LETTER_${ch}`)
      );
      expect(entry).toBeDefined();
      expect(entry?.twoHanded).toBe(false);
    }

    for (let n = 0; n <= 10; n++) {
      const entry = ASL_DICTIONARY.find(
        (item) => item.category === 'numbers' && item.gloss === String(n)
      );
      expect(entry).toBeDefined();
      expect(entry?.twoHanded).toBe(false);
    }
  });

  it('classifies chart-aligned one-handed ASL fingerspelling letters including P, Q, E, S, J, Z', () => {
    const predict = (hand: ReturnType<typeof makeBaseHand>, trail?: Parameters<typeof predictAlphabetFromFrame>[1]) =>
      predictAlphabetFromFrame({ timestamp: 1, rightHand: hand, handedness: ['Right'], lightingScore: 80 }, trail)[0].gloss;

    // A: fist with thumb straight alongside index knuckle
    const handA = makeBaseHand();
    handA[2] = { x: 0.46, y: 0.54, z: 0 };
    handA[3] = { x: 0.45, y: 0.5, z: 0 };
    handA[4] = { x: 0.45, y: 0.47, z: 0 };
    expect(predict(handA)).toBe('A');

    // B: 4 fingers upright together, thumb tucked
    const handB = makeBaseHand();
    [6, 10, 14, 18].forEach((pip, i) => {
      handB[pip] = { x: 0.48 + i * 0.015, y: 0.45, z: 0 };
    });
    [8, 12, 16, 20].forEach((tip, i) => {
      handB[tip] = { x: 0.48 + i * 0.015, y: 0.36, z: 0 };
    });
    expect(predict(handB)).toBe('B');

    // E: 4 fingertips curled just above tucked thumb
    const handE = makeBaseHand();
    handE[8] = { x: 0.48, y: 0.53, z: 0 };
    handE[12] = { x: 0.5, y: 0.53, z: 0 };
    handE[4] = { x: 0.5, y: 0.56, z: 0 };
    expect(predict(handE)).toBe('E');

    // F: thumb+index pinched, middle+ring+pinky upright
    const handF = makeBaseHand();
    handF[4] = { x: 0.48, y: 0.52, z: 0 };
    handF[8] = { x: 0.485, y: 0.525, z: 0 };
    [10, 14, 18].forEach((pip, i) => {
      handF[pip] = { x: 0.5 + i * 0.02, y: 0.45, z: 0 };
    });
    [12, 16, 20].forEach((tip, i) => {
      handF[tip] = { x: 0.5 + i * 0.02, y: 0.36, z: 0 };
    });
    expect(predict(handF)).toBe('F');

    // G & H: horizontal side-pointing
    const handG = makeBaseHand();
    handG[6] = { x: 0.44, y: 0.51, z: 0 };
    handG[8] = { x: 0.36, y: 0.51, z: 0 };
    expect(predict(handG)).toBe('G');

    const handH = makeBaseHand();
    handH[6] = { x: 0.44, y: 0.51, z: 0 };
    handH[8] = { x: 0.36, y: 0.51, z: 0 };
    handH[10] = { x: 0.44, y: 0.53, z: 0 };
    handH[12] = { x: 0.36, y: 0.53, z: 0 };
    expect(predict(handH)).toBe('H');

    // I vs dynamic J
    const handI = makeBaseHand();
    handI[18] = { x: 0.54, y: 0.45, z: 0 };
    handI[20] = { x: 0.54, y: 0.36, z: 0 };
    expect(predict(handI)).toBe('I');
    expect(
      predict(handI, {
        indexTips: [],
        pinkyTips: [
          { x: 0.54, y: 0.36, z: 0 },
          { x: 0.52, y: 0.4, z: 0 },
          { x: 0.48, y: 0.42, z: 0 },
          { x: 0.46, y: 0.38, z: 0 },
        ],
      })
    ).toBe('J');

    // L & Y & W
    const handL = makeBaseHand();
    handL[3] = { x: 0.45, y: 0.55, z: 0 };
    handL[4] = { x: 0.4, y: 0.54, z: 0 };
    handL[6] = { x: 0.48, y: 0.45, z: 0 };
    handL[8] = { x: 0.48, y: 0.36, z: 0 };
    expect(predict(handL)).toBe('L');

    const handY = makeBaseHand();
    handY[3] = { x: 0.44, y: 0.52, z: 0 };
    handY[4] = { x: 0.39, y: 0.49, z: 0 };
    handY[18] = { x: 0.55, y: 0.46, z: 0 };
    handY[20] = { x: 0.57, y: 0.38, z: 0 };
    expect(predict(handY)).toBe('Y');

    const handW = makeBaseHand();
    [6, 10, 14].forEach((pip, i) => {
      handW[pip] = { x: 0.47 + i * 0.03, y: 0.45, z: 0 };
    });
    [8, 12, 16].forEach((tip, i) => {
      handW[tip] = { x: 0.46 + i * 0.04, y: 0.36, z: 0 };
    });
    expect(predict(handW)).toBe('W');

    // P & Q: downward-pointing index+middle (P) and index (Q)
    const handP = makeBaseHand();
    handP[5] = { x: 0.48, y: 0.54, z: 0 };
    handP[6] = { x: 0.48, y: 0.61, z: 0 };
    handP[8] = { x: 0.48, y: 0.69, z: 0 };
    handP[9] = { x: 0.5, y: 0.54, z: 0 };
    handP[10] = { x: 0.5, y: 0.61, z: 0 };
    handP[12] = { x: 0.5, y: 0.69, z: 0 };
    expect(predict(handP)).toBe('P');

    const handQ = makeBaseHand();
    handQ[5] = { x: 0.48, y: 0.54, z: 0 };
    handQ[6] = { x: 0.48, y: 0.61, z: 0 };
    handQ[8] = { x: 0.48, y: 0.69, z: 0 };
    expect(predict(handQ)).toBe('Q');

    // Dynamic Z
    const handZ = makeBaseHand();
    handZ[6] = { x: 0.48, y: 0.45, z: 0 };
    handZ[8] = { x: 0.48, y: 0.36, z: 0 };
    expect(
      predict(handZ, {
        indexTips: [
          { x: 0.45, y: 0.36, z: 0 },
          { x: 0.53, y: 0.36, z: 0 },
          { x: 0.45, y: 0.41, z: 0 },
          { x: 0.53, y: 0.41, z: 0 },
        ],
        pinkyTips: [],
      })
    ).toBe('Z');
  });

  it('recognizes numbers 1 through 10 aligned with the uploaded ASL Numbers chart', () => {
    const predictNum = (hand: ReturnType<typeof makeBaseHand>) =>
      predictNumberFromFrame({ timestamp: 1, rightHand: hand, handedness: ['Right'], lightingScore: 80 })[0].gloss;

    // 1: index up
    const n1 = makeBaseHand();
    n1[6] = { x: 0.48, y: 0.45, z: 0 };
    n1[8] = { x: 0.48, y: 0.36, z: 0 };
    expect(predictNum(n1)).toBe('1');

    // 2: index + middle spread V
    const n2 = makeBaseHand();
    n2[6] = { x: 0.47, y: 0.45, z: 0 };
    n2[8] = { x: 0.45, y: 0.36, z: 0 };
    n2[10] = { x: 0.51, y: 0.45, z: 0 };
    n2[12] = { x: 0.53, y: 0.36, z: 0 };
    expect(predictNum(n2)).toBe('2');

    // 3: index + middle + ring up (chart #3)
    const n3 = makeBaseHand();
    [6, 10, 14].forEach((pip, i) => {
      n3[pip] = { x: 0.47 + i * 0.03, y: 0.45, z: 0 };
    });
    [8, 12, 16].forEach((tip, i) => {
      n3[tip] = { x: 0.46 + i * 0.04, y: 0.36, z: 0 };
    });
    expect(predictNum(n3)).toBe('3');

    // 4: 4 fingers up, thumb tucked
    const n4 = makeBaseHand();
    [6, 10, 14, 18].forEach((pip, i) => {
      n4[pip] = { x: 0.47 + i * 0.02, y: 0.45, z: 0 };
    });
    [8, 12, 16, 20].forEach((tip, i) => {
      n4[tip] = { x: 0.47 + i * 0.02, y: 0.36, z: 0 };
    });
    expect(predictNum(n4)).toBe('4');

    // 5: all 5 fingers open
    const n5 = makeBaseHand();
    n5[3] = { x: 0.44, y: 0.52, z: 0 };
    n5[4] = { x: 0.39, y: 0.48, z: 0 };
    [6, 10, 14, 18].forEach((pip, i) => {
      n5[pip] = { x: 0.47 + i * 0.02, y: 0.45, z: 0 };
    });
    [8, 12, 16, 20].forEach((tip, i) => {
      n5[tip] = { x: 0.47 + i * 0.02, y: 0.36, z: 0 };
    });
    expect(predictNum(n5)).toBe('5');

    // 6: thumb+index circle, 3 fingers upright (chart #6)
    const n6 = makeBaseHand();
    n6[4] = { x: 0.48, y: 0.52, z: 0 };
    n6[8] = { x: 0.485, y: 0.525, z: 0 };
    [10, 14, 18].forEach((pip, i) => {
      n6[pip] = { x: 0.5 + i * 0.02, y: 0.45, z: 0 };
    });
    [12, 16, 20].forEach((tip, i) => {
      n6[tip] = { x: 0.5 + i * 0.02, y: 0.36, z: 0 };
    });
    expect(predictNum(n6)).toBe('6');

    // 7: index+middle crossed (chart #7)
    const n7 = makeBaseHand();
    n7[5] = { x: 0.48, y: 0.51, z: 0 };
    n7[6] = { x: 0.49, y: 0.45, z: 0 };
    n7[8] = { x: 0.505, y: 0.36, z: 0 };
    n7[9] = { x: 0.5, y: 0.5, z: 0 };
    n7[10] = { x: 0.495, y: 0.45, z: 0 };
    n7[12] = { x: 0.485, y: 0.36, z: 0 };
    expect(predictNum(n7)).toBe('7');

    // 8: index + ring + pinky extended
    const n8 = makeBaseHand();
    [6, 14, 18].forEach((pip, i) => {
      n8[pip] = { x: 0.47 + i * 0.03, y: 0.45, z: 0 };
    });
    [8, 16, 20].forEach((tip, i) => {
      n8[tip] = { x: 0.47 + i * 0.03, y: 0.36, z: 0 };
    });
    expect(predictNum(n8)).toBe('8');

    // 9: index + middle pointing downward (chart #9)
    const n9 = makeBaseHand();
    n9[5] = { x: 0.48, y: 0.54, z: 0 };
    n9[6] = { x: 0.48, y: 0.61, z: 0 };
    n9[8] = { x: 0.48, y: 0.69, z: 0 };
    n9[9] = { x: 0.5, y: 0.54, z: 0 };
    n9[10] = { x: 0.5, y: 0.61, z: 0 };
    n9[12] = { x: 0.5, y: 0.69, z: 0 };
    expect(predictNum(n9)).toBe('9');

    // 10: closed fist facing front (chart #10)
    const n10 = makeBaseHand();
    expect(predictNum(n10)).toBe('10');

    // 0: pinched O-ring raised above knuckles
    const n0 = makeBaseHand();
    n0[6] = { x: 0.48, y: 0.46, z: 0 };
    n0[8] = { x: 0.45, y: 0.49, z: 0 };
    n0[4] = { x: 0.45, y: 0.5, z: 0 };
    n0[12] = { x: 0.47, y: 0.5, z: 0 };
    expect(predictNum(n0)).toBe('0');
  });

  it('ignores a resting low second hand and accepts steady signs via majority vote', async () => {
    const classifier = new GeometricLandmarkClassifier();
    const activeW = makeBaseHand(0.5, 0.55);
    [6, 10, 14].forEach((pip, i) => {
      activeW[pip] = { x: 0.47 + i * 0.03, y: 0.4, z: 0 };
    });
    [8, 12, 16].forEach((tip, i) => {
      activeW[tip] = { x: 0.46 + i * 0.04, y: 0.31, z: 0 };
    });
    const lowRestHand = makeBaseHand(0.25, 0.88);
    const preds = classifier.predictFromFrame({
      timestamp: 50,
      leftHand: lowRestHand,
      rightHand: activeW,
      handedness: ['Left', 'Right'],
      lightingScore: 80,
    });
    expect(preds[0].gloss).toBe('WATER');

    const pipeline = new RecognitionPipeline();
    const cfg = {
      confidenceThreshold: 0.72,
      unknownThreshold: 0.45,
      duplicateCooldownMs: 1400,
      mode: 'asl-alphabets' as const,
    };
    const handL = makeBaseHand();
    handL[3] = { x: 0.45, y: 0.55, z: 0 };
    handL[4] = { x: 0.4, y: 0.54, z: 0 };
    handL[6] = { x: 0.48, y: 0.45, z: 0 };
    handL[8] = { x: 0.48, y: 0.36, z: 0 };

    let accepted: string | null = null;
    for (let i = 0; i < 6; i++) {
      const res = await pipeline.processFrame(
        { timestamp: 100 + i * 33, rightHand: handL, handedness: ['Right'], lightingScore: 80 },
        30,
        cfg
      );
      if (res.acceptedGloss) accepted = res.acceptedGloss;
    }
    expect(accepted).toBe('L');
  });
});

describe('SignBridgeMascot3D animation states', () => {
  it('defines all 7 required states and produces finite articulated targets', () => {
    const expectedLabels = [
      'Idle',
      'Hello Wave',
      'Listening',
      'Explaining',
      'Sign Mode',
      'AI Processing',
      'Success',
    ];
    expect(MASCOT_STATES.map((s) => s.label)).toEqual(expectedLabels);

    for (const meta of MASCOT_STATES) {
      const pose = getMascotStateTargets(meta.id, 1.25);
      expect(pose.rFingers).toHaveLength(5);
      expect(pose.lFingers).toHaveLength(5);
      for (const curl of [...pose.rFingers, ...pose.lFingers]) {
        expect(Number.isFinite(curl)).toBe(true);
      }
      expect(Number.isFinite(pose.rShoulderZ)).toBe(true);
      expect(Number.isFinite(pose.lShoulderZ)).toBe(true);
      expect(Number.isFinite(pose.headY)).toBe(true);
    }
  });
});

describe('HeroCalibration and SectionTransition animations', () => {
  it('renders HeroCalibration hero content, radar skeleton, CTAs, and stats', () => {
    render(
      <MemoryRouter>
        <HeroCalibration signCount={67} />
      </MemoryRouter>
    );

    expect(
      screen.getAllByText(/Indian Sign Language \(ISL\)|American Sign Language \(ASL\)/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('SignBridge AI')).toBeInTheDocument();
    expect(
      screen.getByText('Every Sign Matters. Every Voice Deserves to Be Heard.')
    ).toBeInTheDocument();
    expect(screen.getByText('Start ASL Translation')).toBeInTheDocument();
    expect(screen.getByText('Two-Way Live Chat')).toBeInTheDocument();
    expect(screen.getByText('ASL Academy')).toBeInTheDocument();
    expect(screen.queryByText('Sign Standards')).not.toBeInTheDocument();
    expect(screen.queryByText('Libraries')).not.toBeInTheDocument();
    expect(
      screen.getByLabelText('MediaPipe 21-point hand landmark radar calibration visual')
    ).toBeInTheDocument();
  });

  it('renders SectionTransition active view cleanly', () => {
    render(
      <SectionTransition sectionKey="/translate">
        <div>Active Translator Content</div>
      </SectionTransition>
    );

    expect(screen.getByText('Active Translator Content')).toBeInTheDocument();
  });

  it('toggles Light/Dark Obsidian Gold theme via navbar button and persists to localStorage', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<div>Home Body</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(container.querySelector('.obsidian-canvas')).not.toBeNull();
    expect(container.querySelector('.theme-dark')).not.toBeNull();

    const toggleBtn = screen.getByRole('button', { name: /Switch to Light mode/i });
    fireEvent.click(toggleBtn);

    expect(container.querySelector('.theme-light')).not.toBeNull();
    expect(window.localStorage.getItem('signbridge-theme')).toBe('light');

    const toggleBackBtn = screen.getByRole('button', { name: /Switch to Dark mode/i });
    fireEvent.click(toggleBackBtn);

    expect(container.querySelector('.theme-dark')).not.toBeNull();
    expect(window.localStorage.getItem('signbridge-theme')).toBe('dark');
  });

  it('uses the Home page mascot 360° avatar view inside ASL Academy', () => {
    render(
      <MemoryRouter>
        <AiTutorPage />
      </MemoryRouter>
    );

    expect(screen.getByText('ASL Learning Academy')).toBeInTheDocument();
    expect(screen.getByText(/3D SIGNBRIDGE AVATAR • 360° VIEW/i)).toBeInTheDocument();
    expect(screen.getByTitle('Toggle 360° auto-rotation')).toBeInTheDocument();
    expect(hasPose('thank_you')).toBe(true);
    expect(hasPose('alpha_a')).toBe(true);
    expect(getPoseTargets('wave_hello', 1.0).rFingers).toHaveLength(5);
  });

  it('renders updated AboutPage with architecture stats and demo quick links', () => {
    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/About SignBridge AI & Architecture/i)).toBeInTheDocument();
    expect(screen.getByText('360° Interactive')).toBeInTheDocument();
    expect(screen.getByText('3-Minute Demonstration Guide')).toBeInTheDocument();
  });

  it('renders searchable A-Z ISL Drive Video Library and ASL switcher in DictionaryPage', () => {
    render(
      <MemoryRouter>
        <DictionaryPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/SignBridge Dual Dictionary \(ISL & ASL\)/i)).toBeInTheDocument();
    expect(screen.getAllByText('All Dictionary Videos').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Folder A')).toBeInTheDocument();
    expect(screen.getByText('Folder Z')).toBeInTheDocument();
  });

  it('supports ISL mode and Drive video lookups across Live Translator, Sign Academy, and Two-Way Chat', () => {
    const folders = getIslDriveFoldersForText('Hello water');
    expect(folders.map((f) => f.folder.folderName)).toEqual(['H', 'W']);

    const { unmount: unmountTranslator } = render(
      <MemoryRouter>
        <LiveTranslatorPage />
      </MemoryRouter>
    );
    expect(
      screen.getByText(/Indian Sign Language \(ISL\) • Drive Video Library & Custom Calibration/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Browse 27 ISL Drive Folders')).toBeInTheDocument();
    unmountTranslator();

    const { unmount: unmountTutor } = render(
      <MemoryRouter>
        <AiTutorPage />
      </MemoryRouter>
    );
    expect(screen.getByText('ISL Learning Academy')).toBeInTheDocument();
    expect(screen.getByText('ASL Learning Academy')).toBeInTheDocument();
    expect(screen.getByText(/ISL A–Z Video Folders \(26\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/ISL A–Z Video Folders \(26\)/i));
    fireEvent.click(screen.getByRole('button', { name: /^ISL Letter A/i }));
    expect(screen.getByText('LETTER A')).toBeInTheDocument();
    expect(screen.getByText('Pose: alpha_a')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^ISL Letter C/i }));
    expect(screen.getByText('LETTER C')).toBeInTheDocument();
    expect(screen.getByText('Pose: alpha_c')).toBeInTheDocument();

    expect(screen.getByText('Auto-Speak')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Read aloud ISL lesson/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Speak practice feedback/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Speak LETTER C$/i })).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Search ISL lessons and video folders');
    fireEvent.change(searchInput, { target: { value: 'Z' } });
    expect(screen.getByRole('button', { name: /^ISL Letter Z/i })).toBeInTheDocument();
    unmountTutor();

    render(
      <MemoryRouter>
        <TwoWayConversationPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Real-Time Two-Way Conversation')).toBeInTheDocument();
    expect(screen.getByText(/Hearing Person's Side \(Speech \/ Text → ISL\)/i)).toBeInTheDocument();
  });

  it('plays matching Google Drive folder inline when a word is not in the 3D dictionary', () => {
    render(
      <SignDemonstrationPlayer
        signs={[]}
        unsupportedTokens={['astronaut']}
        language="en"
      />
    );
    expect(
      screen.getByTitle('Google Drive Sign Videos for ASTRONAUT')
    ).toHaveAttribute('src', expect.stringContaining('drive.google.com/embeddedfolderview'));
  });

  it('translates website header and hero UI across EN, TE, and HI from header switcher', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<HeroCalibration signCount={ASL_DICTIONARY.length} />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    const langSelect = screen.getByLabelText('Select spoken and written output language');
    fireEvent.change(langSelect, { target: { value: 'te' } });
    expect(screen.getByText('లైవ్ అనువాదకుడు')).toBeInTheDocument();
    expect(screen.getByText('ప్రతి సంజ్ఞ ముఖ్యం. ప్రతి గొంతు వినబడాలి.')).toBeInTheDocument();

    fireEvent.change(langSelect, { target: { value: 'hi' } });
    expect(screen.getByText('लाइव अनुवादक')).toBeInTheDocument();
    expect(screen.getByText('हर संकेत मायने रखता है। हर आवाज़ सुनी जानी चाहिए।')).toBeInTheDocument();

    fireEvent.change(langSelect, { target: { value: 'en' } });
    expect(screen.getByText('Live Translator')).toBeInTheDocument();
  });

  it('recognizes two-handed and one-handed ISLRTC A-Z alphabets in ISL mode', async () => {
    const predictIsl2 = (
      leftHand: ReturnType<typeof makeBaseHand>,
      rightHand: ReturnType<typeof makeBaseHand>
    ) =>
      predictIslAlphabetFromFrame({
        timestamp: 1,
        leftHand,
        rightHand,
        handedness: ['Left', 'Right'],
        lightingScore: 80,
      })[0].gloss;

    // Two-handed A: both fists with thumbs touching upright
    const islAL = makeBaseHand(0.42, 0.6);
    islAL[3] = { x: 0.46, y: 0.52, z: 0 };
    islAL[4] = { x: 0.495, y: 0.47, z: 0 };
    const islAR = makeBaseHand(0.58, 0.6);
    islAR[3] = { x: 0.54, y: 0.52, z: 0 };
    islAR[4] = { x: 0.505, y: 0.47, z: 0 };
    expect(predictIsl2(islAL, islAR)).toBe('A');

    // Two-handed T: left upright index + right horizontal index resting across top tip
    const islTL = makeBaseHand(0.48, 0.6);
    islTL[6] = { x: 0.48, y: 0.45, z: 0 };
    islTL[8] = { x: 0.48, y: 0.36, z: 0 };
    const islTR = makeBaseHand(0.58, 0.45);
    islTR[5] = { x: 0.55, y: 0.36, z: 0 };
    islTR[6] = { x: 0.51, y: 0.36, z: 0 };
    islTR[8] = { x: 0.47, y: 0.36, z: 0 };
    expect(predictIsl2(islTL, islTR)).toBe('T');

    // Two-handed X: both index fingers crossed near PIP joints
    const islXL = makeBaseHand(0.42, 0.6);
    islXL[5] = { x: 0.44, y: 0.51, z: 0 };
    islXL[6] = { x: 0.5, y: 0.46, z: 0 };
    islXL[8] = { x: 0.55, y: 0.39, z: 0 };
    const islXR = makeBaseHand(0.58, 0.6);
    islXR[5] = { x: 0.56, y: 0.51, z: 0 };
    islXR[6] = { x: 0.5, y: 0.46, z: 0 };
    islXR[8] = { x: 0.45, y: 0.39, z: 0 };
    expect(predictIsl2(islXL, islXR)).toBe('X');

    // One-handed ISL I, V, U, L
    const islI = makeBaseHand();
    islI[6] = { x: 0.48, y: 0.45, z: 0 };
    islI[8] = { x: 0.48, y: 0.36, z: 0 };
    expect(
      predictIslAlphabetFromFrame({
        timestamp: 1,
        rightHand: islI,
        handedness: ['Right'],
        lightingScore: 80,
      })[0].gloss
    ).toBe('I');

    const islV = makeBaseHand();
    islV[6] = { x: 0.47, y: 0.45, z: 0 };
    islV[8] = { x: 0.44, y: 0.36, z: 0 };
    islV[10] = { x: 0.51, y: 0.45, z: 0 };
    islV[12] = { x: 0.54, y: 0.36, z: 0 };
    expect(
      predictIslAlphabetFromFrame({
        timestamp: 1,
        rightHand: islV,
        handedness: ['Right'],
        lightingScore: 80,
      })[0].gloss
    ).toBe('V');

    // Verify RecognitionPipeline routes isl + asl-alphabets mode cleanly
    const pipeline = new RecognitionPipeline();
    pipeline.setSignLanguage('isl');
    let res;
    for (let i = 0; i < 6; i++) {
      res = await pipeline.processFrame(
        {
          timestamp: 100 + i * 50,
          leftHand: islTL,
          rightHand: islTR,
          handedness: ['Left', 'Right'],
          lightingScore: 85,
        },
        30,
        {
          confidenceThreshold: 0.72,
          unknownThreshold: 0.45,
          duplicateCooldownMs: 1200,
          mode: 'asl-alphabets',
          signLanguage: 'isl',
        }
      );
    }
    expect(res?.topPredictions[0].gloss).toBe('T');
  });
});
