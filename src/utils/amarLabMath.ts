export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface SixDofKinematicsResult {
  endEffector: Point3D;
  wristCenter: Point3D;
  jointPositions: Point3D[];
  manipulabilityIndex: number;
  jacobianCondition: 'regular' | 'elbow_singularity' | 'wrist_singularity' | 'shoulder_singularity';
  isSingularity: boolean;
  singularityReason?: string;
}

type Mat4 = [
  [number, number, number, number],
  [number, number, number, number],
  [number, number, number, number],
  [number, number, number, number]
];

function mat4Identity(): Mat4 {
  return [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1],
  ];
}

function mat4Mul(a: Mat4, b: Mat4): Mat4 {
  const res = mat4Identity();
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      res[i][j] = a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j] + a[i][3] * b[3][j];
    }
  }
  return res;
}

/**
 * Standard Denavit-Hartenberg (DH) transformation matrix:
 * T = RotZ(theta) * TransZ(d) * TransX(a) * RotX(alpha)
 */
function dhTransform(thetaRad: number, d: number, a: number, alphaRad: number): Mat4 {
  const ct = Math.cos(thetaRad);
  const st = Math.sin(thetaRad);
  const ca = Math.cos(alphaRad);
  const sa = Math.sin(alphaRad);

  return [
    [ct, -st * ca, st * sa, a * ct],
    [st, ct * ca, -ct * sa, a * st],
    [0, sa, ca, d],
    [0, 0, 0, 1],
  ];
}

/**
 * 6-DoF Industrial Articulated Arm (PUMA-style spherical wrist) DH geometry (units: meters):
 * - Joint 1 (theta1): Base yaw around vertical Z (d1 = 0.25m, alpha1 = +pi/2)
 * - Joint 2 (theta2): Shoulder pitch (a2 = 0.40m, alpha2 = 0)
 * - Joint 3 (theta3): Elbow pitch (a3 = 0.35m, alpha3 = -pi/2)
 * - Joint 4 (theta4): Forearm roll (d4 = 0.15m, alpha4 = +pi/2)
 * - Joint 5 (theta5): Wrist pitch (alpha5 = -pi/2)
 * - Joint 6 (theta6): Flange roll + tool offset (d6 = 0.18m, a6 = 0.04m asymmetric tool tip)
 */
function computeChainPoints(jointsDeg: number[]): Point3D[] {
  const q = jointsDeg.map((deg) => ((Number.isFinite(deg) ? deg : 0) * Math.PI) / 180);

  const dhParams: Array<[number, number, number, number]> = [
    [q[0] || 0, 0.25, 0.0, Math.PI / 2],
    [(q[1] || 0) + Math.PI / 2, 0.0, 0.4, 0.0],
    [q[2] || 0, 0.0, 0.35, -Math.PI / 2],
    [q[3] || 0, 0.15, 0.0, Math.PI / 2],
    [q[4] || 0, 0.0, 0.0, -Math.PI / 2],
    [q[5] || 0, 0.18, 0.04, 0.0],
  ];

  const points: Point3D[] = [{ x: 0, y: 0, z: 0 }];
  let T = mat4Identity();

  for (const [theta, d, a, alpha] of dhParams) {
    T = mat4Mul(T, dhTransform(theta, d, a, alpha));
    points.push({ x: T[0][3], y: T[1][3], z: T[2][3] });
  }

  return points;
}

/**
 * Determinant of a symmetric 3x3 matrix (for Yoshikawa manipulability w = sqrt(det(J_v * J_v^T))).
 */
function det3x3(m: number[][]): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

/**
 * Computes full 6-DoF Denavit-Hartenberg forward kinematics, numerical 3x6 translational Jacobian,
 * Yoshikawa manipulability index w = sqrt(det(J*J^T)), and physical singularities
 * (elbow extension, wrist gimbal lock, overhead shoulder singularity).
 */
export function computeSixDofKinematics(jointsDeg: number[]): SixDofKinematicsResult {
  const safeJoints = Array.from({ length: 6 }, (_, i) => Number(jointsDeg[i] ?? 0));
  const points = computeChainPoints(safeJoints);
  const endEffector = points[points.length - 1];
  const wristCenter = points[4]; // Center of spherical wrist (after J4)

  // Finite-difference translational Jacobian J_v (3 x 6), partial derivative wrt radians
  const epsDeg = 0.05;
  const epsRad = (epsDeg * Math.PI) / 180;
  const Jv: number[][] = [
    [0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0],
  ];

  for (let j = 0; j < 6; j++) {
    const plus = [...safeJoints];
    const minus = [...safeJoints];
    plus[j] += epsDeg;
    minus[j] -= epsDeg;
    const pPlus = computeChainPoints(plus).pop()!;
    const pMinus = computeChainPoints(minus).pop()!;
    Jv[0][j] = (pPlus.x - pMinus.x) / (2 * epsRad);
    Jv[1][j] = (pPlus.y - pMinus.y) / (2 * epsRad);
    Jv[2][j] = (pPlus.z - pMinus.z) / (2 * epsRad);
  }

  // JJ^T (3x3)
  const JJT = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let k = 0; k < 6; k++) sum += Jv[r][k] * Jv[c][k];
      JJT[r][c] = sum;
    }
  }

  const detJJT = Math.max(0, det3x3(JJT));
  const manipulabilityIndex = Math.sqrt(detJJT);

  // Check geometric singular configurations explicitly:
  // 1) Elbow singularity: link2 & forearm aligned -> sin(theta3) ≈ 0 (here theta3 = -90° aligns or 0° with dh)
  // Using DH offset: wrist radial alignment sin(q3) / cos(q3) checked via manipulability drop + wrist theta5 ≈ 0
  const theta5Rad = (safeJoints[4] * Math.PI) / 180;
  const wristSingularity = Math.abs(Math.sin(theta5Rad)) < 0.06;

  // Shoulder singularity when wrist center passes directly above base Z axis (sqrt(wx^2 + wy^2) < 0.03)
  const wristRadial = Math.hypot(wristCenter.x, wristCenter.y);
  const shoulderSingularity = wristRadial < 0.035;

  // Elbow singularity when manipulability collapses near arm full extension
  const elbowSingularity = manipulabilityIndex < 0.025 && !wristSingularity && !shoulderSingularity;

  let jacobianCondition: SixDofKinematicsResult['jacobianCondition'] = 'regular';
  let singularityReason: string | undefined;

  if (wristSingularity) {
    jacobianCondition = 'wrist_singularity';
    singularityReason = 'Сингулярность кисти (θ₅ ≈ 0° или ±180°): оси θ₄ и θ₆ вырождаются в одну линию (Gimbal Lock).';
  } else if (shoulderSingularity) {
    jacobianCondition = 'shoulder_singularity';
    singularityReason = 'Плечевая сингулярность: центр кисти над вертикальной осью базы θ₁.';
  } else if (elbowSingularity) {
    jacobianCondition = 'elbow_singularity';
    singularityReason = 'Локтевая сингулярность: манипулятор полностью вытянут, падение индекса манипулируемости.';
  }

  return {
    endEffector,
    wristCenter,
    jointPositions: points,
    manipulabilityIndex,
    jacobianCondition,
    isSingularity: jacobianCondition !== 'regular',
    singularityReason,
  };
}

export interface ThermodynamicsResult {
  deltaH: number; // kJ/mol (at 298 K ref)
  deltaS: number; // kJ/(mol*K) (at 298 K ref)
  deltaG: number; // kJ/mol at T
  isExothermic: boolean;
  isSpontaneous: boolean;
}

export function computeGibbsFreeEnergy(deltaH: number, deltaS: number, tempK: number): ThermodynamicsResult {
  const safeT = Number.isFinite(tempK) && tempK > 0 ? tempK : 298;
  const deltaG = deltaH - safeT * deltaS;
  return {
    deltaH,
    deltaS,
    deltaG: Math.round(deltaG * 10) / 10,
    isExothermic: deltaH < 0,
    isSpontaneous: deltaG < 0,
  };
}
