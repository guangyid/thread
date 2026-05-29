export const IK_VIEWER_PRESETS = {
  'Mixer Sequence': {
    default: {
      imageWidth: 840,
      imageHeight: 600,
      intrinsics: [
        [724.245117, 0, 398.59574],
        [0, 724.051245, 294.852887],
        [0, 0, 1],
      ],
      cropPadding: 1.1,
      clipPadding: 0.14,
      quantileRatio: 0.02,
      swayYawDeg: 5.2,
      swayPitchDeg: 1.4,
      swaySpeed: 0.0009,
    },
    predMask: {
      cropPadding: 1.08,
      clipPadding: 0.18,
    },
    gtMask: {
      cropPadding: 1.08,
      clipPadding: 0.18,
    },
  },
  'Ketchup Sequence': {
    default: {
      imageWidth: 840,
      imageHeight: 600,
      intrinsics: [
        [723.280078, 0, 421.224976],
        [0, 723.130518, 268.856708],
        [0, 0, 1],
      ],
      cropPadding: 1.34,
      clipPadding: 0.18,
      quantileRatio: 0.02,
      swayYawDeg: 4.8,
      swayPitchDeg: 1.2,
      swaySpeed: 0.00085,
    },
    predMask: {
      cropPadding: 1.24,
      clipPadding: 0.22,
      quantileRatio: 0.03,
    },
    gtMask: {
      cropPadding: 1.24,
      clipPadding: 0.22,
      quantileRatio: 0.03,
    },
  },
};

export function getViewerPreset(rowLabel, columnKey) {
  const rowPreset = IK_VIEWER_PRESETS[rowLabel];
  if (!rowPreset?.default) {
    return null;
  }
  return {
    ...rowPreset.default,
    ...(rowPreset[columnKey] || {}),
  };
}
