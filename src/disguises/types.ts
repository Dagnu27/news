import type React from 'react';

export interface DisguiseUnlockContext {
  unlockHash: string;
  duressHash: string;
  onUnlock: () => void;
  onDuress: () => void;
  demoMode: boolean;
}

/**
 * Clean Disguise interface (Section 6) so calculator and game skins can be added later.
 */
export interface DisguiseSkin {
  id: string;
  displayName: string;
  render: (ctx: DisguiseUnlockContext) => React.ReactNode;
  checkUnlock: (
    candidate: string,
    expectedHash: string
  ) => Promise<boolean>;
}
