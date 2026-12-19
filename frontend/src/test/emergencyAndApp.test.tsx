import { describe, expect, it } from 'vitest';
import { getMascotStateTargets, MASCOT_STATES } from '../components/avatar/mascotStates';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { EmergencyPage } from '../pages/EmergencyPage';
import { LandingPage } from '../pages/LandingPage';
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
import { analyzeMotionTrajectory, ESSENTIAL_28_GLOSSES, ESSENTIAL_ISL_GLOSSES, GeometricLandmarkClassifier, RecognitionPipeline, VOLUME_2_50_GLOSSES } from '../services/ai/signClassifier';
import {
  predictIslAlphabetFromFrame,
  predictNumberFromFrame,
} from '../services/ai/alphabetClassifier';
import { speechService } from '../services/speechService';
import { useSettingsStore } from '../stores/useSettingsStore';
import { ISL_DICTIONARY } from '../data/islDictionary';
import { translateTextToIsl } from '../services/reverseTranslator';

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

describe('EmergencyPage, ISL Recognition & Confidence Gating', () => {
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
    expect(screen.getByText('I need medicine.')).toBeInTheDocument();
    expect(screen.queryByText('Please contact an interpreter.')).not.toBeInTheDocument();
    expect(screen.getByText('I am lost.')).toBeInTheDocument();
    expect(screen.getAllByText('🆘').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('🩺')).toBeInTheDocument();
    expect(screen.getByText('💧')).toBeInTheDocument();
    expect(screen.getByText('🤕')).toBeInTheDocument();
    expect(screen.getByText('👨‍👩‍👧‍👦')).toBeInTheDocument();
    expect(screen.getByText('🧏')).toBeInTheDocument();
    expect(screen.getByText('✍️')).toBeInTheDocument();
    expect(screen.getByText('💊')).toBeInTheDocument();
    expect(screen.getByText('🧭')).toBeInTheDocument();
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

  it('restricts word recognition strictly to the 78 Essential ISL Guide signs (Vol 1 28 + Vol 2 50, zero Drive-only signs)', () => {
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
    expect(ESSENTIAL_28_GLOSSES.size).toBe(28);
    expect(VOLUME_2_50_GLOSSES.size).toBe(50);
    expect(ESSENTIAL_ISL_GLOSSES.size).toBe(78);
    expect(preds[0].gloss).toBe('NAME');
    for (const pred of preds) {
      expect(pred.isUnknown || ESSENTIAL_ISL_GLOSSES.has(pred.gloss)).toBe(true);
    }
    expect(ESSENTIAL_ISL_GLOSSES.has('KNOW')).toBe(false);
    expect(ESSENTIAL_ISL_GLOSSES.has('CAR')).toBe(false);
    expect(ESSENTIAL_ISL_GLOSSES.has('SCHOOL')).toBe(false);
  });

  it('includes all ISLRTC A-Z letters and 0-10 numbers in ISL_DICTIONARY with zero ASL entries', () => {
    const twoHandedLetters = new Set('ABDEFGHJKMNPQRSTWXYZ'.split(''));
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    for (const ch of letters) {
      const entry = ISL_DICTIONARY.find(
        (item) =>
          item.category === 'alphabets' &&
          (item.gloss === ch || item.gloss === `LETTER_${ch}`)
      );
      expect(entry).toBeDefined();
      expect(entry?.id).toMatch(/^isl-/);
      expect(entry?.twoHanded).toBe(twoHandedLetters.has(ch));
    }

    for (let n = 0; n <= 10; n++) {
      const entry = ISL_DICTIONARY.find(
        (item) => item.category === 'numbers' && item.gloss === String(n)
      );
      expect(entry).toBeDefined();
      expect(entry?.id).toMatch(/^isl-/);
      expect(entry?.twoHanded).toBe(false);
    }

    expect(ISL_DICTIONARY.every((item) => !item.id.startsWith('asl-'))).toBe(true);
  });

  it('recognizes numbers 1 through 10 cleanly for ISL', () => {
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
      mode: 'isl-alphabets' as const,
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
      screen.getAllByText(/Indian Sign Language \(ISL\)/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('SignBridge AI')).toBeInTheDocument();
    expect(
      screen.getByText('Every Sign Matters. Every Voice Deserves to Be Heard.')
    ).toBeInTheDocument();
    expect(screen.getByText('Start ISL Translation')).toBeInTheDocument();
    expect(screen.getByText('Two-Way Live Chat')).toBeInTheDocument();
    expect(screen.getByText('ISL Academy')).toBeInTheDocument();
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

  it('uses the Home page mascot 360° avatar view inside ISL Academy', () => {
    render(
      <MemoryRouter>
        <AiTutorPage />
      </MemoryRouter>
    );

    expect(screen.getByText('ISL Learning Academy')).toBeInTheDocument();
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

  it('renders searchable A-Z ISL Drive Video Library and ISL 3D Dictionary tabs in DictionaryPage', () => {
    render(
      <MemoryRouter>
        <DictionaryPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Indian Sign Language \(ISL\) Dictionary/i)).toBeInTheDocument();
    expect(screen.getByText(/ISL Drive Video Library \(A–Z\)/i)).toBeInTheDocument();
    expect(screen.getByText(/ISL 3D Sign Dictionary/i)).toBeInTheDocument();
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
            <Route path="/" element={<HeroCalibration signCount={ISL_DICTIONARY.length} />} />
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

  it('translates Camera Standby and AI Recognition Panel across TE and HI', () => {
    render(
      <MemoryRouter initialEntries={['/translate']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/translate" element={<LiveTranslatorPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    const langSelect = screen.getByLabelText('Select spoken and written output language');
    fireEvent.change(langSelect, { target: { value: 'te' } });
    expect(screen.getByText('కెమెరా స్టాండ్‌బై')).toBeInTheDocument();
    expect(screen.getByText('AI గుర్తింపు ప్యానెల్')).toBeInTheDocument();

    fireEvent.change(langSelect, { target: { value: 'hi' } });
    expect(screen.getByText('कैमरा स्टैंडबाय')).toBeInTheDocument();
    expect(screen.getByText('AI पहचान पैनल')).toBeInTheDocument();

    fireEvent.change(langSelect, { target: { value: 'en' } });
    expect(screen.getByText('Camera Standby')).toBeInTheDocument();
    expect(screen.getByText('AI Recognition Panel')).toBeInTheDocument();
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

    // Verify RecognitionPipeline routes isl-alphabets mode cleanly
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
          mode: 'isl-alphabets',
          signLanguage: 'isl',
        }
      );
    }
    expect(res?.topPredictions[0].gloss).toBe('T');
  });

  it('plays Telugu cloud/backend audio when native te-IN voice is missing and clears English voiceURI on language switch', () => {
    const store = useSettingsStore.getState();
    store.updateSpeech({ language: 'en', selectedVoiceURI: 'Microsoft David Desktop - English (United States)' });
    store.setLanguage('te');
    expect(useSettingsStore.getState().speech.language).toBe('te');
    expect(useSettingsStore.getState().speech.selectedVoiceURI).toBeNull();

    const playedUrls: string[] = [];
    const OriginalAudio = globalThis.Audio;
    class MockAudio {
      src = '';
      volume = 1;
      playbackRate = 1;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      setAttribute() {}
      play() {
        playedUrls.push(this.src);
        return Promise.resolve();
      }
      pause() {}
    }
    globalThis.Audio = MockAudio as unknown as typeof Audio;
    try {
      const res = speechService.speak('నమస్కారం', 'te', {
        fallbackEnglishText: 'Hello',
      });
      expect(res.ok).toBe(true);
      expect(res.usedCloudAudio).toBe(true);
      expect(res.usedFallbackEnglish).toBeUndefined();
      expect(playedUrls[0]).toContain('/api/tts?lang=te');
    } finally {
      speechService.stopSpeaking();
      globalThis.Audio = OriginalAudio;
    }
  });

  it('highlights the Emergency Communication Block with emojis and link on LandingPage', () => {
    useSettingsStore.getState().setLanguage('en');
    const origIO = globalThis.IntersectionObserver;
    class MockIntersectionObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    globalThis.IntersectionObserver =
      MockIntersectionObserver as unknown as typeof IntersectionObserver;
    try {
      render(
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      );

      expect(screen.getByText('Emergency Communication Block')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Open Emergency Board/i })).toHaveAttribute(
        'href',
        '/emergency'
      );
      expect(screen.getByText('💊')).toBeInTheDocument();
      expect(screen.getByText('🆘')).toBeInTheDocument();
    } finally {
      globalThis.IntersectionObserver = origIO;
    }
  });

  it('performs every emergency sign and Perform All sequence on the 3D Emergency Sign Avatar', () => {
    useSettingsStore.getState().setLanguage('en');

    const expectedEmergencyPoses: Array<[string, string, string]> = [
      ['HELP', 'I need help.', 'help_lift'],
      ['DOCTOR', 'I need a doctor.', 'doctor_pulse'],
      ['WATER', 'I need water.', 'water_chin'],
      ['PAIN', 'I am in pain.', 'pain_twist'],
      ['FAMILY', 'Please contact my family.', 'family_circle'],
      ['DEAF', 'I cannot hear you.', 'deaf_ear'],
      ['WRITE', 'Please write your message.', 'write_palm'],
      ['MEDICINE', 'I need medicine.', 'medicine_palm'],
      ['LOST', 'I am lost.', 'lost_search'],
    ];

    for (const [, , poseKey] of expectedEmergencyPoses) {
      expect(hasPose(poseKey)).toBe(true);
      expect(getPoseTargets(poseKey, 0.5)).toBeDefined();
    }

    render(
      <MemoryRouter>
        <EmergencyPage />
      </MemoryRouter>
    );

    expect(screen.getByText('3D Emergency Sign Avatar')).toBeInTheDocument();
    expect(screen.getByText('Pose: help_lift')).toBeInTheDocument();

    for (const [gloss, phraseText, poseKey] of expectedEmergencyPoses) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(phraseText, 'i') }));
      expect(screen.getByText(`Emergency Sign: ${gloss} (1 / 1)`)).toBeInTheDocument();
      expect(screen.getByText(`Pose: ${poseKey}`)).toBeInTheDocument();
    }

    fireEvent.click(screen.getByRole('button', { name: /Perform All \(21\)/i }));
    expect(screen.getByText('All Emergency Signs (1 / 21)')).toBeInTheDocument();
    expect(screen.getByText('Pose: help_lift')).toBeInTheDocument();

    for (let idx = 1; idx < expectedEmergencyPoses.length; idx++) {
      fireEvent.click(screen.getByRole('button', { name: 'Next sign' }));
      const [, , poseKey] = expectedEmergencyPoses[idx];
      expect(screen.getByText(`All Emergency Signs (${idx + 1} / 21)`)).toBeInTheDocument();
      expect(screen.getByText(`Pose: ${poseKey}`)).toBeInTheDocument();
    }
  });

  it('scopes Sentence Builder language toggle to that box only without changing overall website language', () => {
    useSettingsStore.getState().setLanguage('en');

    render(
      <MemoryRouter initialEntries={['/translate']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/translate" element={<LiveTranslatorPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Live Translator')).toBeInTheDocument();
    expect(screen.getByText('Intelligent AI Sentence Builder')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Set sentence builder language to Telugu/i })
    );

    // Only the Sentence Builder box translates to Telugu
    expect(screen.getByText('తెలివైన AI వాక్య నిర్మాణి')).toBeInTheDocument();
    // Overall website header and sibling panels stay in English
    expect(useSettingsStore.getState().speech.language).toBe('en');
    expect(screen.getByText('Live Translator')).toBeInTheDocument();
    expect(screen.getByText('Camera Standby')).toBeInTheDocument();
    expect(screen.getByText('AI Recognition Panel')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Set sentence builder language to Hindi/i })
    );
    expect(screen.getByText('बुद्धिमान AI वाक्य निर्माता')).toBeInTheDocument();
    expect(useSettingsStore.getState().speech.language).toBe('en');
    expect(screen.getByText('Live Translator')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Set sentence builder language to English/i })
    );
    expect(screen.getByText('Intelligent AI Sentence Builder')).toBeInTheDocument();
  });

  it('filters Emergency Communication Mode across Hospital, Police, Accidents, and Other Urgent categories', () => {
    useSettingsStore.getState().setLanguage('en');

    render(
      <MemoryRouter>
        <EmergencyPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Call Emergency helpline 112/i })).toHaveAttribute('href', 'tel:112');
    expect(screen.getByRole('link', { name: /Call Ambulance helpline 108/i })).toHaveAttribute('href', 'tel:108');
    expect(screen.getByRole('link', { name: /Call Police helpline 100/i })).toHaveAttribute('href', 'tel:100');
    expect(screen.getByRole('link', { name: /Call Fire helpline 101/i })).toHaveAttribute('href', 'tel:101');

    fireEvent.click(screen.getByRole('tab', { name: /Hospital/i }));
    expect(screen.getByText('Take me to the nearest hospital.')).toBeInTheDocument();
    expect(screen.getByText('Please call an ambulance (108).')).toBeInTheDocument();
    expect(screen.queryByText('Where is the nearest police station?')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Police/i }));
    expect(screen.getByText('Where is the nearest police station?')).toBeInTheDocument();
    expect(screen.getByText('My bag or phone was stolen.')).toBeInTheDocument();
    expect(screen.queryByText('There has been an accident!')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Accidents/i }));
    expect(screen.getByText('There has been an accident!')).toBeInTheDocument();
    expect(screen.getByText('Fire! Please call the fire brigade (101).')).toBeInTheDocument();
    expect(screen.queryByText('Take me to the nearest hospital.')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Other Urgent/i }));
    expect(screen.getByText('Please make a phone call for me.')).toBeInTheDocument();
    expect(screen.getByText('Stop! Danger ahead.')).toBeInTheDocument();
  });

  it('supports all 28 Essential ISL Guide signs across 3D Avatar poses, MediaPipe landmarks, and translator', () => {
    const essential28 = [
      'HELLO', 'NAMASTE', 'MORNING', 'GOODBYE',
      'THANK_YOU', 'SORRY', 'PLEASE', 'WELCOME',
      'YES', 'NO', 'EXCUSE_ME', 'GOOD_NIGHT',
      'WATER', 'FOOD', 'HUNGRY', 'SLEEP',
      'HELP', 'STOP', 'DOCTOR', 'HOSPITAL',
      'PAIN', 'ACCIDENT', 'CALL', 'FIRE',
      'HOME', 'NAME', 'HAPPY', 'LOVE',
    ];

    for (const gloss of essential28) {
      const entry = ISL_DICTIONARY.find((s) => s.gloss === gloss);
      expect(entry).toBeDefined();
      expect(entry?.avatarPoseKey).toBeTruthy();
      expect(hasPose(entry!.avatarPoseKey!)).toBe(true);
      expect(getPoseTargets(entry!.avatarPoseKey!, 0.6)).toBeDefined();
    }

    const classifier = new GeometricLandmarkClassifier();

    const makeOpenPalm = (cx: number, cy: number) => {
      const h = makeBaseHand(cx, cy);
      h[3] = { x: cx - 0.05, y: cy - 0.04, z: 0 };
      h[4] = { x: cx - 0.08, y: cy - 0.07, z: 0 };
      [5, 9, 13, 17].forEach((m, i) => {
        h[m] = { x: cx - 0.03 + i * 0.02, y: cy - 0.1, z: 0 };
      });
      [6, 10, 14, 18].forEach((p, i) => {
        h[p] = { x: cx - 0.03 + i * 0.02, y: cy - 0.15, z: 0 };
      });
      [8, 12, 16, 20].forEach((t, i) => {
        h[t] = { x: cx - 0.03 + i * 0.02, y: cy - 0.21, z: 0 };
      });
      return h;
    };

    // NAMASTE: both open palms pressed closely together at chest
    const namastePred = classifier.predictFromFrame({
      timestamp: 1,
      leftHand: makeOpenPalm(0.46, 0.56),
      rightHand: makeOpenPalm(0.54, 0.56),
      handedness: ['Left', 'Right'],
      lightingScore: 80,
    });
    expect(namastePred[0].gloss).toBe('NAMASTE');

    // LOVE: crossed open arms over chest
    const lovePred = classifier.predictFromFrame({
      timestamp: 2,
      leftHand: makeOpenPalm(0.62, 0.54),
      rightHand: makeOpenPalm(0.38, 0.54),
      handedness: ['Left', 'Right'],
      lightingScore: 80,
    });
    expect(lovePred[0].gloss).toBe('LOVE');

    // ACCIDENT: both fists meeting inward at chest
    const accPred = classifier.predictFromFrame({
      timestamp: 3,
      leftHand: makeBaseHand(0.44, 0.56),
      rightHand: makeBaseHand(0.56, 0.56),
      handedness: ['Left', 'Right'],
      lightingScore: 80,
    });
    expect(accPred[0].gloss).toBe('ACCIDENT');

    // HOSPITAL: index & middle together near upper arm/shoulder
    const hosp = makeBaseHand(0.62, 0.56);
    hosp[6] = { x: 0.61, y: 0.48, z: 0 };
    hosp[8] = { x: 0.61, y: 0.4, z: 0 };
    hosp[10] = { x: 0.625, y: 0.48, z: 0 };
    hosp[12] = { x: 0.625, y: 0.4, z: 0 };
    expect(
      classifier.predictFromFrame({
        timestamp: 4,
        rightHand: hosp,
        handedness: ['Right'],
        lightingScore: 80,
      })[0].gloss
    ).toBe('HOSPITAL');

    // HUNGRY: flat hand sliding downward along chest
    const mkFlat = (cy: number) => {
      const h = makeOpenPalm(0.5, cy);
      h[3] = { x: 0.48, y: cy - 0.04, z: 0 };
      h[4] = { x: 0.49, y: cy - 0.06, z: 0 };
      return h;
    };
    const hungryHistory = [0.46, 0.5, 0.54, 0.58].map((cy, idx) => ({
      timestamp: 10 + idx,
      rightHand: mkFlat(cy),
      handedness: ['Right' as const],
      lightingScore: 80,
    }));
    expect(
      classifier.predictFromFrame(hungryHistory[hungryHistory.length - 1], hungryHistory)[0].gloss
    ).toBe('HUNGRY');

    // SLEEP: open palm drawing downward over face/forehead
    const sleepHistory = [0.36, 0.4, 0.44, 0.48].map((cy, idx) => ({
      timestamp: 20 + idx,
      rightHand: makeOpenPalm(0.5, cy),
      handedness: ['Right' as const],
      lightingScore: 80,
    }));
    expect(
      classifier.predictFromFrame(sleepHistory[sleepHistory.length - 1], sleepHistory)[0].gloss
    ).toBe('SLEEP');

    // Translator supports all new Essential ISL Guide keywords
    const res = translateTextToIsl('Namaste, excuse me, I am hungry, goodbye and good night');
    expect(res.islGlossSequence).toEqual([
      'NAMASTE',
      'EXCUSE_ME',
      'I',
      'HUNGRY',
      'GOODBYE',
      'GOOD_NIGHT',
    ]);
    expect(res.unsupportedTokens).toEqual([]);
  });

  it('allows Two-Way Speech Mode in English, Telugu, and Hindi, translates to English, and converts to ISL signs', async () => {
    useSettingsStore.getState().setLanguage('en');
    useSettingsStore.getState().setOnline(false);

    type MockResultItem = ArrayLike<{ transcript: string }> & { isFinal?: boolean };
    const instances: Array<{
      lang: string;
      interimResults: boolean;
      onresult: ((ev: { results: ArrayLike<MockResultItem> }) => void) | null;
      onerror: ((ev: { error: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    }> = [];

    class MockSpeechRecognition {
      lang = '';
      interimResults = false;
      onresult: ((ev: { results: ArrayLike<MockResultItem> }) => void) | null = null;
      onerror: ((ev: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        instances.push(this);
      }
      stop() {
        this.onend?.();
      }
    }

    const win = window as unknown as Record<string, unknown>;
    const prevRec = win.SpeechRecognition;
    win.SpeechRecognition = MockSpeechRecognition;

    try {
      render(
        <MemoryRouter>
          <TwoWayConversationPage />
        </MemoryRouter>
      );

      // Select Telugu speech mode while website UI stays in English
      fireEvent.click(screen.getByRole('button', { name: 'Speak in తెలుగు' }));
      expect(useSettingsStore.getState().speech.language).toBe('en');

      fireEvent.click(screen.getByRole('button', { name: /Toggle Speech Mode/i }));
      expect(instances[0].lang).toBe('te-IN');

      // Simulate Telugu speech input
      instances[0].onresult?.({
        results: [[{ transcript: 'నాకు నీళ్ళు కావాలి' }]],
      });
      instances[0].onend?.();

      await waitFor(() => {
        expect(screen.getAllByText('I want some water.').length).toBeGreaterThanOrEqual(1);
      });
      expect(screen.getByText(/Translated \(TE → English → ISL\)/i)).toBeInTheDocument();
      expect(screen.getByText('ISL Sign Sequence (1 / 3)')).toBeInTheDocument();
      expect(screen.getByText('I + WANT + WATER')).toBeInTheDocument();

      // Switch to Hindi speech mode
      fireEvent.click(screen.getByRole('button', { name: 'Speak in हिन्दी' }));
      fireEvent.click(screen.getByRole('button', { name: /Toggle Speech Mode/i }));
      expect(instances[1].lang).toBe('hi-IN');

      instances[1].onresult?.({
        results: [[{ transcript: 'मुझे मदद चाहिए' }]],
      });
      instances[1].onend?.();

      await waitFor(() => {
        expect(screen.getAllByText('I need help.').length).toBeGreaterThanOrEqual(1);
      });
      expect(screen.getByText(/Translated \(HI → English → ISL\)/i)).toBeInTheDocument();

      // Switch back to English speech mode: phonetic "ela vunnavu" even as interim text before onend translates & signs
      fireEvent.click(screen.getByRole('button', { name: 'Speak in English' }));
      fireEvent.click(screen.getByRole('button', { name: /Toggle Speech Mode/i }));
      expect(instances[2].lang).toBe('en-IN');

      const interimResult = Object.assign([{ transcript: 'ela vunnavu' }], { isFinal: false });
      instances[2].onresult?.({ results: [interimResult] });
      await waitFor(() => {
        expect(screen.getByText(/Hearing speech:/i)).toBeInTheDocument();
      });
      instances[2].onend?.();

      await waitFor(() => {
        expect(screen.getAllByText('How are you?').length).toBeGreaterThanOrEqual(1);
      });
      expect(screen.getByText('YOU + HOW')).toBeInTheDocument();
      expect(screen.getByText('ISL Sign Sequence (1 / 2)')).toBeInTheDocument();

      // Clicking Telugu while mic is already listening seamlessly restarts recognition in te-IN
      fireEvent.click(screen.getByRole('button', { name: /Toggle Speech Mode/i }));
      expect(instances[3].lang).toBe('en-IN');
      fireEvent.click(screen.getByRole('button', { name: 'Speak in తెలుగు' }));
      expect(instances[4].lang).toBe('te-IN');
    } finally {
      win.SpeechRecognition = prevRec;
      useSettingsStore.getState().setOnline(true);
    }
  });

  it('supports all 50 Volume 2 ISL signs across 3D Avatar poses, MediaPipe landmarks, and reverse translator', () => {
    const vol2 = [
      'BROTHER', 'SISTER', 'TEACHER', 'STUDENT', 'CHILD', 'PEOPLE',
      'TODAY', 'TOMORROW', 'YESTERDAY', 'NIGHT', 'TIME', 'LATE',
      'WHY', 'WHEN', 'HOW_MANY', 'I', 'YOU', 'WE',
      'STAND', 'WALK', 'RUN', 'READ', 'WRITE', 'LISTEN',
      'SEE', 'SPEAK', 'LEARN', 'GIVE', 'TAKE', 'OPEN',
      'CLOSE', 'BIG', 'SMALL', 'HOT', 'COLD', 'BAD',
      'TEA', 'MILK', 'FRUIT', 'BUY', 'KEY', 'CLOTHES',
      'BUS', 'TRAIN', 'AIRPLANE', 'ROAD', 'LEFT', 'RIGHT',
      'TIRED', 'ANGRY',
    ];
    expect(vol2).toHaveLength(50);

    for (const gloss of vol2) {
      const entry = ISL_DICTIONARY.find((s) => s.gloss === gloss);
      expect(entry).toBeDefined();
      expect(entry?.avatarPoseKey).toBeTruthy();
      expect(hasPose(entry!.avatarPoseKey!)).toBe(true);
      const targets = getPoseTargets(entry!.avatarPoseKey!, 0.7);
      expect(targets.rFingers).toHaveLength(5);
      expect(targets.lFingers).toHaveLength(5);
    }

    const classifier = new GeometricLandmarkClassifier();

    // AIRPLANE: ILY hand (thumb + index + pinky extended)
    const ily = makeBaseHand(0.5, 0.5);
    ily[3] = { x: 0.45, y: 0.47, z: 0 };
    ily[4] = { x: 0.41, y: 0.43, z: 0 };
    ily[6] = { x: 0.48, y: 0.35, z: 0 };
    ily[8] = { x: 0.48, y: 0.25, z: 0 };
    ily[18] = { x: 0.54, y: 0.37, z: 0 };
    ily[20] = { x: 0.54, y: 0.28, z: 0 };
    expect(
      classifier.predictFromFrame({
        timestamp: 10,
        rightHand: ily,
        handedness: ['Right'],
        lightingScore: 80,
      })[0].gloss
    ).toBe('AIRPLANE');

    // BROTHER: both index fingers extended horizontally inward meeting near center
    const bLeft = makeBaseHand(0.36, 0.55);
    bLeft[5] = { x: 0.42, y: 0.52, z: 0 };
    bLeft[6] = { x: 0.46, y: 0.52, z: 0 };
    bLeft[8] = { x: 0.49, y: 0.52, z: 0 };
    const bRight = makeBaseHand(0.64, 0.55);
    bRight[5] = { x: 0.58, y: 0.52, z: 0 };
    bRight[6] = { x: 0.54, y: 0.52, z: 0 };
    bRight[8] = { x: 0.51, y: 0.52, z: 0 };
    expect(
      classifier.predictFromFrame({
        timestamp: 11,
        leftHand: bLeft,
        rightHand: bRight,
        handedness: ['Left', 'Right'],
        lightingScore: 80,
      })[0].gloss
    ).toBe('BROTHER');

    // Reverse translator maps Volume 2 sentences with WH-final order
    const rev = translateTextToIsl('Tomorrow we read and buy fruit when');
    expect(rev.islGlossSequence).toEqual(['TOMORROW', 'WE', 'READ', 'BUY', 'FRUIT', 'WHEN']);
    expect(rev.unsupportedTokens).toEqual([]);
  });

  it('recognizes dynamic motion trajectories, facial expressions, head movements, and body posture', async () => {
    // 1. Horizontal wave motion -> GOODBYE & motion telemetry populated
    const makeOpenPalmAt = (cx: number, cy: number) => {
      const h = makeBaseHand(cx, cy);
      h[3] = { x: cx - 0.05, y: cy - 0.04, z: 0 };
      h[4] = { x: cx - 0.08, y: cy - 0.07, z: 0 };
      [5, 9, 13, 17].forEach((m, i) => {
        h[m] = { x: cx - 0.03 + i * 0.02, y: cy - 0.1, z: 0 };
      });
      [6, 10, 14, 18].forEach((p, i) => {
        h[p] = { x: cx - 0.03 + i * 0.02, y: cy - 0.15, z: 0 };
      });
      [8, 12, 16, 20].forEach((t, i) => {
        h[t] = { x: cx - 0.03 + i * 0.02, y: cy - 0.21, z: 0 };
      });
      return h;
    };

    const waveXs = [0.46, 0.54, 0.45, 0.55, 0.46, 0.54];
    const pipeline = new RecognitionPipeline();
    let lastRes;
    for (let i = 0; i < waveXs.length; i++) {
      lastRes = await pipeline.processFrame(
        {
          timestamp: 100 + i * 40,
          rightHand: makeOpenPalmAt(waveXs[i], 0.5),
          handedness: ['Right'],
          lightingScore: 80,
          faceExpression: {
            browRaise: 0.45,
            browFurrow: 0.05,
            smile: 0.1,
            jawOpen: 0.05,
            label: 'question',
          },
          headMovement: { pitch: 0, yaw: 0.2, roll: 0, label: 'shaking' },
          bodyPosture: { shoulderTilt: 0, shoulderDrop: 0.04, forwardLean: 0, label: 'slumped' },
        },
        30,
        { confidenceThreshold: 0.72, unknownThreshold: 0.45, duplicateCooldownMs: 1200 }
      );
    }

    expect(lastRes?.motion?.isDynamic).toBe(true);
    expect(lastRes?.motion?.direction).toBe('wave');
    expect(lastRes?.headMovement?.label).toBe('shaking');
    expect(lastRes?.bodyPosture?.label).toBe('slumped');
    expect(lastRes?.nonManualGrammar?.isQuestion).toBe(true);
    expect(lastRes?.nonManualGrammar?.isNegated).toBe(true);

    // 2. Motion-based OPEN (two hands spreading outward) vs CLOSE (two hands coming inward)
    const openHistory = [0.42, 0.36, 0.3, 0.24].map((lx, idx) => ({
      timestamp: idx * 33,
      leftHand: makeOpenPalmAt(lx, 0.55),
      rightHand: makeOpenPalmAt(1 - lx, 0.55),
      handedness: ['Left' as const, 'Right' as const],
      lightingScore: 80,
    }));
    const trajOpen = analyzeMotionTrajectory(openHistory);
    expect(trajOpen.direction).toBe('opening');

    const classifier = new GeometricLandmarkClassifier();
    expect(
      classifier.predictFromFrame(openHistory[openHistory.length - 1], openHistory)[0].gloss
    ).toBe('OPEN');

    // 3. Angry facial expression + upward hands -> ANGRY
    const angryHistory = [0.64, 0.6, 0.56, 0.52].map((cy, idx) => ({
      timestamp: idx * 33,
      leftHand: makeOpenPalmAt(0.4, cy),
      rightHand: makeOpenPalmAt(0.6, cy),
      handedness: ['Left' as const, 'Right' as const],
      lightingScore: 80,
      faceExpression: {
        browRaise: 0.05,
        browFurrow: 0.6,
        smile: 0,
        jawOpen: 0.1,
        mouthFrown: 0.4,
        label: 'angry' as const,
      },
    }));
    expect(
      classifier.predictFromFrame(angryHistory[angryHistory.length - 1], angryHistory)[0].gloss
    ).toBe('ANGRY');

    // 4. Slumped body posture + downward open hands -> TIRED
    const tiredHistory = [0.46, 0.5, 0.54, 0.58].map((cy, idx) => ({
      timestamp: idx * 33,
      leftHand: makeOpenPalmAt(0.42, cy),
      rightHand: makeOpenPalmAt(0.58, cy),
      handedness: ['Left' as const, 'Right' as const],
      lightingScore: 80,
      bodyPosture: { shoulderTilt: 0, shoulderDrop: 0.05, forwardLean: 0, label: 'slumped' as const },
    }));
    expect(
      classifier.predictFromFrame(tiredHistory[tiredHistory.length - 1], tiredHistory)[0].gloss
    ).toBe('TIRED');
  });

  it('includes every ISL dictionary sign across both Sign Academy and Dictionary with valid 3D poses and deep links', () => {
    const dictGlosses = new Set(ISL_DICTIONARY.map((s) => s.gloss));
    for (const gloss of ESSENTIAL_ISL_GLOSSES) {
      expect(dictGlosses.has(gloss)).toBe(true);
    }
    for (let n = 0; n <= 10; n++) {
      expect(dictGlosses.has(String(n))).toBe(true);
    }
    for (const entry of ISL_DICTIONARY) {
      expect(entry.avatarPoseKey).toBeTruthy();
      expect(hasPose(entry.avatarPoseKey!)).toBe(true);
    }

    const { unmount: unmountTutor } = render(
      <MemoryRouter initialEntries={['/tutor?sign=isl-brother']}>
        <AiTutorPage />
      </MemoryRouter>
    );
    expect(screen.getByText(`All ISL Signs (${ISL_DICTIONARY.length})`)).toBeInTheDocument();
    expect(screen.getByText(/Numbers 0–10 \(11\)/i)).toBeInTheDocument();
    expect(screen.getByText('Pose: brother_touch')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View in Dictionary/i })).toHaveAttribute(
      'href',
      '/dictionary?sign=isl-brother'
    );
    unmountTutor();

    render(
      <MemoryRouter initialEntries={['/dictionary?sign=isl-how-many']}>
        <DictionaryPage />
      </MemoryRouter>
    );
    expect(screen.getByText(`ISL 3D Sign Dictionary (${ISL_DICTIONARY.length})`)).toBeInTheDocument();
    expect(screen.getByText('Pose: how_many_flick')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Practice in Sign Academy/i })).toHaveAttribute(
      'href',
      '/tutor?sign=isl-how-many'
    );
  });
});
