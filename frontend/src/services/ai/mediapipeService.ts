import {
  FaceLandmarker,
  FilesetResolver,
  HandLandmarker,
  PoseLandmarker,
  type HandLandmarkerResult,
} from '@mediapipe/tasks-vision';
import type {
  BodyPostureSignals,
  FaceExpressionSignals,
  FrameLandmarks,
  HeadMovementLabel,
  HeadMovementSignals,
  LandmarkPoint,
} from '../../types/sign';
import { estimateLightingScore, smoothLandmarks } from './landmarkProcessor';

class MediaPipeVisionService {
  private handLandmarker: HandLandmarker | null = null;
  private poseLandmarker: PoseLandmarker | null = null;
  private faceLandmarker: FaceLandmarker | null = null;
  private initPromise: Promise<void> | null = null;
  private lastLeft: LandmarkPoint[] | undefined;
  private lastRight: LandmarkPoint[] | undefined;
  private lastPose: LandmarkPoint[] | undefined;
  private lastExpression: FaceExpressionSignals | undefined;
  private lastHeadMovement: HeadMovementSignals | undefined;
  private lastBodyPosture: BodyPostureSignals | undefined;
  private headHistory: Array<{ pitch: number; yaw: number; roll: number }> = [];
  private baselineShoulderY: number | null = null;
  private baselineShoulderWidth: number | null = null;
  private frameIndex = 0;
  private scratchCanvas: HTMLCanvasElement | null = null;
  public initError: string | null = null;

  async initialize(enablePoseAndFace = false): Promise<boolean> {
    if (this.handLandmarker && (!enablePoseAndFace || (this.poseLandmarker && this.faceLandmarker))) {
      return true;
    }

    if (this.handLandmarker && enablePoseAndFace && (!this.poseLandmarker || !this.faceLandmarker)) {
      this.initPromise = null;
    }

    if (!this.initPromise) {
      this.initPromise = (async () => {
        try {
          this.initError = null;
          const vision = await FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
          );

          if (!this.handLandmarker) {
            const createHand = async (delegate: 'GPU' | 'CPU') =>
              HandLandmarker.createFromOptions(vision, {
                baseOptions: {
                  modelAssetPath:
                    'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
                  delegate,
                },
                runningMode: 'VIDEO',
                numHands: 2,
                minHandDetectionConfidence: 0.45,
                minHandPresenceConfidence: 0.45,
                minTrackingConfidence: 0.45,
              });

            try {
              this.handLandmarker = await createHand('GPU');
            } catch {
              this.handLandmarker = await createHand('CPU');
            }
          }

          if (enablePoseAndFace) {
            if (!this.poseLandmarker) {
              const createPose = async (delegate: 'GPU' | 'CPU') =>
                PoseLandmarker.createFromOptions(vision, {
                  baseOptions: {
                    modelAssetPath:
                      'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
                    delegate,
                  },
                  runningMode: 'VIDEO',
                  numPoses: 1,
                });
              try {
                this.poseLandmarker = await createPose('GPU');
              } catch {
                try {
                  this.poseLandmarker = await createPose('CPU');
                } catch {
                  this.poseLandmarker = null;
                }
              }
            }

            if (!this.faceLandmarker) {
              const createFace = async (delegate: 'GPU' | 'CPU') =>
                FaceLandmarker.createFromOptions(vision, {
                  baseOptions: {
                    modelAssetPath:
                      'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
                    delegate,
                  },
                  runningMode: 'VIDEO',
                  numFaces: 1,
                  outputFaceBlendshapes: true,
                });
              try {
                this.faceLandmarker = await createFace('GPU');
              } catch {
                try {
                  this.faceLandmarker = await createFace('CPU');
                } catch {
                  this.faceLandmarker = null;
                }
              }
            }
          }
        } catch (err) {
          this.initError =
            err instanceof Error
              ? err.message
              : 'Failed to load MediaPipe vision models. Check network or WebGL support.';
          this.handLandmarker = null;
          this.poseLandmarker = null;
          this.faceLandmarker = null;
        }
      })();
    }

    await this.initPromise;
    return this.handLandmarker !== null;
  }

  private extractFaceSignals(
    video: HTMLVideoElement,
    timestampMs: number
  ): {
    expression?: FaceExpressionSignals;
    headSample?: { pitch: number; yaw: number; roll: number };
  } {
    if (!this.faceLandmarker) return {};
    try {
      const faceResult = this.faceLandmarker.detectForVideo(video, timestampMs);
      const cats = faceResult.faceBlendshapes?.[0]?.categories;
      const faceLm = faceResult.faceLandmarks?.[0];

      let expression: FaceExpressionSignals | undefined;
      if (cats && cats.length > 0) {
        const score = (name: string) =>
          cats.find((c) => c.categoryName === name)?.score ?? 0;

        const browRaise = Math.max(
          score('browInnerUp'),
          (score('browOuterUpLeft') + score('browOuterUpRight')) / 2
        );
        const browFurrow = (score('browDownLeft') + score('browDownRight')) / 2;
        const smile = (score('mouthSmileLeft') + score('mouthSmileRight')) / 2;
        const mouthFrown = (score('mouthFrownLeft') + score('mouthFrownRight')) / 2;
        const eyeWide = (score('eyeWideLeft') + score('eyeWideRight')) / 2;
        const noseSneer = (score('noseSneerLeft') + score('noseSneerRight')) / 2;
        const jawOpen = score('jawOpen');

        let label: FaceExpressionSignals['label'] = 'neutral';
        if (browFurrow > 0.36 && (mouthFrown > 0.25 || noseSneer > 0.25)) {
          label = 'angry';
        } else if ((browRaise > 0.36 && jawOpen > 0.28) || (eyeWide > 0.38 && jawOpen > 0.26)) {
          label = 'surprised';
        } else if (browRaise > 0.34) {
          label = 'question';
        } else if (browFurrow > 0.3 || mouthFrown > 0.32) {
          label = 'concern';
        } else if (smile > 0.32) {
          label = 'affirmative';
        }

        expression = { browRaise, browFurrow, smile, jawOpen, mouthFrown, eyeWide, label };
      }

      let headSample: { pitch: number; yaw: number; roll: number } | undefined;
      if (faceLm && faceLm.length > 454) {
        const nose = faceLm[1];
        const forehead = faceLm[10];
        const chin = faceLm[152];
        const leftCheek = faceLm[234];
        const rightCheek = faceLm[454];
        const faceHeight = Math.max(0.05, chin.y - forehead.y);
        const faceWidth = Math.max(0.05, Math.abs(rightCheek.x - leftCheek.x));
        const midY = (forehead.y + chin.y) / 2;
        const midX = (leftCheek.x + rightCheek.x) / 2;
        const pitch = (nose.y - midY) / faceHeight;
        const yaw = (nose.x - midX) / faceWidth;
        const roll = Math.atan2(rightCheek.y - leftCheek.y, rightCheek.x - leftCheek.x);
        headSample = { pitch, yaw, roll };
      }

      return { expression, headSample };
    } catch {
      return {};
    }
  }

  private updateHeadMovement(
    sample: { pitch: number; yaw: number; roll: number } | undefined,
    pose?: LandmarkPoint[]
  ): HeadMovementSignals {
    let resolved = sample;
    if (!resolved && pose && pose.length > 8) {
      const nose = pose[0];
      const lEar = pose[7];
      const rEar = pose[8];
      if (nose && lEar && rEar) {
        const earMidX = (lEar.x + rEar.x) / 2;
        const earMidY = (lEar.y + rEar.y) / 2;
        const earSpan = Math.max(0.04, Math.abs(rEar.x - lEar.x));
        resolved = {
          pitch: (nose.y - earMidY) / earSpan,
          yaw: (nose.x - earMidX) / earSpan,
          roll: Math.atan2(rEar.y - lEar.y, rEar.x - lEar.x),
        };
      }
    }

    if (!resolved) {
      return { pitch: 0, yaw: 0, roll: 0, label: 'steady' };
    }

    this.headHistory.push(resolved);
    if (this.headHistory.length > 14) {
      this.headHistory.shift();
    }

    let label: HeadMovementLabel = 'steady';
    if (this.headHistory.length >= 5) {
      const pitches = this.headHistory.map((h) => h.pitch);
      const yaws = this.headHistory.map((h) => h.yaw);
      const pitchRange = Math.max(...pitches) - Math.min(...pitches);
      const yawRange = Math.max(...yaws) - Math.min(...yaws);

      if (yawRange > 0.14 && yawRange > pitchRange * 1.15) {
        label = 'shaking';
      } else if (pitchRange > 0.11 && pitchRange >= yawRange) {
        label = 'nodding';
      } else if (Math.abs(resolved.roll) > 0.18) {
        label = 'tilted';
      }
    } else if (Math.abs(resolved.roll) > 0.18) {
      label = 'tilted';
    }

    return {
      pitch: resolved.pitch,
      yaw: resolved.yaw,
      roll: resolved.roll,
      label,
    };
  }

  private extractBodyPosture(pose: LandmarkPoint[] | undefined): BodyPostureSignals | undefined {
    if (!pose || pose.length <= 12) return undefined;
    const nose = pose[0];
    const lShoulder = pose[11];
    const rShoulder = pose[12];
    if (!nose || !lShoulder || !rShoulder) return undefined;

    const shoulderMidY = (lShoulder.y + rShoulder.y) / 2;
    const shoulderWidth = Math.max(0.08, Math.abs(lShoulder.x - rShoulder.x));
    const shoulderTilt = (lShoulder.y - rShoulder.y) / shoulderWidth;
    const neckGap = (shoulderMidY - nose.y) / shoulderWidth;

    if (this.baselineShoulderY === null) {
      this.baselineShoulderY = shoulderMidY;
    } else {
      this.baselineShoulderY = this.baselineShoulderY * 0.985 + shoulderMidY * 0.015;
    }
    if (this.baselineShoulderWidth === null) {
      this.baselineShoulderWidth = shoulderWidth;
    } else {
      this.baselineShoulderWidth = this.baselineShoulderWidth * 0.985 + shoulderWidth * 0.015;
    }

    const shoulderDrop = shoulderMidY - this.baselineShoulderY;
    const forwardLean = (shoulderWidth - this.baselineShoulderWidth) / this.baselineShoulderWidth;

    let label: BodyPostureSignals['label'] = 'upright';
    if (shoulderDrop > 0.035 || neckGap < 0.36) {
      label = 'slumped';
    } else if (shoulderDrop < -0.028 || (lShoulder.z !== undefined && nose.z !== undefined && shoulderTilt > 0.16)) {
      label = 'tense';
    } else if (forwardLean > 0.09 || (nose.z !== undefined && lShoulder.z !== undefined && nose.z - lShoulder.z < -0.22)) {
      label = 'leaning_forward';
    }

    return {
      shoulderTilt,
      shoulderDrop,
      forwardLean,
      label,
    };
  }

  detectFrame(video: HTMLVideoElement, timestampMs: number, enablePoseAndFace = false): FrameLandmarks | null {
    if (!this.handLandmarker || video.readyState < 2) {
      return null;
    }

    if (!this.scratchCanvas && typeof document !== 'undefined') {
      this.scratchCanvas = document.createElement('canvas');
    }

    const handResult: HandLandmarkerResult = this.handLandmarker.detectForVideo(video, timestampMs);

    let leftHand: LandmarkPoint[] | undefined;
    let rightHand: LandmarkPoint[] | undefined;
    const handedness: ('Left' | 'Right')[] = [];

    if (handResult.landmarks && handResult.handednesses) {
      handResult.landmarks.forEach((lmList, idx) => {
        const category = handResult.handednesses[idx]?.[0]?.categoryName;
        const pts: LandmarkPoint[] = lmList.map((pt) => ({ x: pt.x, y: pt.y, z: pt.z }));
        if (category === 'Left' && !leftHand) {
          leftHand = smoothLandmarks(this.lastLeft, pts, 0.68);
          handedness.push('Left');
        } else if (!rightHand) {
          rightHand = smoothLandmarks(this.lastRight, pts, 0.68);
          handedness.push('Right');
        } else if (!leftHand) {
          leftHand = smoothLandmarks(this.lastLeft, pts, 0.68);
          handedness.push('Left');
        }
      });
    }

    this.lastLeft = leftHand;
    this.lastRight = rightHand;
    this.frameIndex += 1;

    // Run Pose and Face every 2nd frame so HandLandmarker stays smooth while capturing head/face/posture
    if (enablePoseAndFace && (this.frameIndex % 2 === 1 || !this.lastPose)) {
      if (this.poseLandmarker) {
        const poseResult = this.poseLandmarker.detectForVideo(video, timestampMs);
        if (poseResult.landmarks?.[0]) {
          this.lastPose = poseResult.landmarks[0].map((pt) => ({
            x: pt.x,
            y: pt.y,
            z: pt.z,
            visibility: pt.visibility,
          }));
          this.lastBodyPosture = this.extractBodyPosture(this.lastPose);
        }
      }
      let headSample: { pitch: number; yaw: number; roll: number } | undefined;
      if (this.faceLandmarker) {
        const faceSignals = this.extractFaceSignals(video, timestampMs);
        if (faceSignals.expression) {
          this.lastExpression = faceSignals.expression;
        }
        headSample = faceSignals.headSample;
      }
      this.lastHeadMovement = this.updateHeadMovement(headSample, this.lastPose);
    }

    const pose = enablePoseAndFace ? this.lastPose : undefined;
    const faceExpression = enablePoseAndFace ? this.lastExpression : undefined;
    const headMovement = enablePoseAndFace ? this.lastHeadMovement : undefined;
    const bodyPosture = enablePoseAndFace ? this.lastBodyPosture : undefined;

    const lightingScore = this.scratchCanvas
      ? estimateLightingScore(video, this.scratchCanvas)
      : 60;

    return {
      timestamp: timestampMs,
      leftHand,
      rightHand,
      pose,
      faceExpression,
      headMovement,
      bodyPosture,
      handedness,
      lightingScore,
    };
  }

  resetSmoothing(): void {
    this.lastLeft = undefined;
    this.lastRight = undefined;
    this.lastPose = undefined;
    this.lastExpression = undefined;
    this.lastHeadMovement = undefined;
    this.lastBodyPosture = undefined;
    this.headHistory = [];
    this.baselineShoulderY = null;
    this.baselineShoulderWidth = null;
    this.frameIndex = 0;
  }

  dispose(): void {
    this.handLandmarker?.close();
    this.poseLandmarker?.close();
    this.faceLandmarker?.close();
    this.handLandmarker = null;
    this.poseLandmarker = null;
    this.faceLandmarker = null;
    this.initPromise = null;
  }
}

export const mediapipeService = new MediaPipeVisionService();
