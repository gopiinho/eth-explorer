export interface Quest {
    id: string;
    title: string;
    description: string;
    rewardTokens: number;
}

export const QUESTS: Quest[] = [];
