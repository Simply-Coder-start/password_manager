export interface GeneratorConfig {
    length: number;
    useUpper: boolean;
    useLower: boolean;
    useNumbers: boolean;
    useSymbols: boolean;
    avoidAmbiguous: boolean;
    type: 'PASSWORD' | 'USERNAME';
    usernameType?: 'RANDOM' | 'MEMORABLE';
}

export interface HistoryItem {
    id: string;
    type: 'PASSWORD' | 'USERNAME';
    value: string; // Decrypted on frontend for display
    strength: 'WEAK' | 'MEDIUM' | 'STRONG';
    timestamp: Date;
}

export interface GeneratorState {
    value: string;
    metrics: {
        entropy: number;
        label: 'WEAK' | 'MEDIUM' | 'STRONG';
    };
    history: HistoryItem[];
}
