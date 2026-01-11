/**
 * GeneratorEngine.js - Logic Hook for Client-Side Generation
 * Implements CSPRNG and Entropy Calculation.
 */

class GeneratorEngine {
    constructor() {
        this.CHAR_SETS = {
            UPPER: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            LOWER: 'abcdefghijklmnopqrstuvwxyz',
            NUM: '0123456789',
            SYM: '!@#$%^&*()_+~`|}{[]:;?><,./-='
        };
        this.AMBIGUOUS = /[1Il0O]/g;

        // Dictionaries for Username Generation
        this.ADJECTIVES = [
            'brave', 'calm', 'cool', 'eager', 'fancy', 'happy', 'jolly', 'kind', 'lively', 'nice',
            'proud', 'silly', 'swift', 'witty', 'zesty', 'bright', 'clever', 'gentle', 'lucky', 'sunny',
            'bold', 'fair', 'grand', 'keen', 'noble', 'plucky', 'sharp', 'vivid', 'wild', 'agile',
            'cyber', 'hyper', 'mega', 'prime', 'ultra', 'sonic', 'rapid', 'daily', 'good', 'best'
        ];
        this.NOUNS = [
            'bear', 'bird', 'cat', 'dog', 'duck', 'eagle', 'fox', 'lion', 'owl', 'panda',
            'shark', 'tiger', 'wolf', 'moon', 'star', 'sky', 'cloud', 'river', 'ocean', 'tree',
            'forest', 'mountain', 'hawk', 'falcon', 'raven', 'cobra', 'viper', 'breeze', 'shadow', 'blaze',
            'pilot', 'ninja', 'coder', 'gamer', 'user', 'admin', 'guest', 'hero', 'king', 'queen'
        ];
        this.FIRST_NAMES = [
            'alex', 'casey', 'drew', 'hayden', 'jordan', 'morgan', 'quinn', 'riley', 'sam', 'taylor',
            'avery', 'blake', 'charlie', 'dakota', 'elliot', 'finley', 'harper', 'jamie', 'kai', 'logan',
            'micah', 'noah', 'parker', 'reese', 'rowan', 'sage', 'sawyer', 'skyler', 'toby', 'zion',
            'james', 'john', 'robert', 'mary', 'sara', 'lisa', 'david', 'paul', 'mark', 'anna'
        ];
        this.LAST_NAMES = [
            'smith', 'jones', 'brown', 'davis', 'miller', 'wilson', 'moore', 'taylor', 'anderson', 'thomas',
            'jackson', 'white', 'harris', 'martin', 'thompson', 'garcia', 'martinez', 'robinson', 'clark', 'rodriguez',
            'lewis', 'lee', 'walker', 'hall', 'allen', 'young', 'hernandez', 'king', 'wright', 'lopez',
            'hill', 'scott', 'green', 'adams', 'baker', 'nelson', 'carter', 'perez', 'roberts', 'turner'
        ];
    }

    generate(config) {
        if (config.type === 'USERNAME') {
            return this.generateUsername(config);
        } else {
            return this.generatePassword(config);
        }
    }

    generatePassword(config) {
        let charset = '';
        if (config.useUpper) charset += this.CHAR_SETS.UPPER;
        if (config.useLower) charset += this.CHAR_SETS.LOWER;
        if (config.useNumbers) charset += this.CHAR_SETS.NUM;
        if (config.useSymbols) charset += this.CHAR_SETS.SYM;

        if (config.avoidAmbiguous) {
            charset = charset.replace(this.AMBIGUOUS, '');
        }

        if (!charset) return { value: '', entropy: 0, label: 'WEAK' };

        const length = Math.max(config.length, 4);
        const value = this.getCryptoRandomString(length, charset);

        return {
            value,
            ...this.calculateEntropy(length, charset.length)
        };
    }

    generateUsername(config) {
        // config: { userStyle: 'SIMPLE' | 'PROFESSIONAL' | 'CASUAL', useNumbers: bool, useSymbols: bool, capitalize: bool }
        const style = config.userStyle || 'CASUAL';
        let base = '';

        switch (style) {
            case 'PROFESSIONAL':
                // firstname.lastname, f.lastname, lastname.firstname
                const fn = this.getRandomItem(this.FIRST_NAMES);
                const ln = this.getRandomItem(this.LAST_NAMES);
                const sep = config.useSymbols ? (Math.random() > 0.5 ? '.' : '_') : '';

                if (Math.random() > 0.5) {
                    base = `${fn}${sep}${ln}`;
                } else if (Math.random() > 0.5) {
                    base = `${fn[0]}${sep}${ln}`;
                } else {
                    base = `${ln}${sep}${fn}`;
                }
                break;

            case 'SIMPLE':
                // adjective + noun (no separator usually)
                base = this.getRandomItem(this.ADJECTIVES) + this.getRandomItem(this.NOUNS);
                break;

            case 'CASUAL':
            default:
                // noun + number, adjective + _ + noun
                if (Math.random() > 0.5 && config.useSymbols) {
                    base = `${this.getRandomItem(this.ADJECTIVES)}${Math.random() > 0.5 ? '_' : '.'}${this.getRandomItem(this.NOUNS)}`;
                } else {
                    base = this.getRandomItem(this.NOUNS);
                }
                break;
        }

        // Apply Modifiers
        if (config.capitalize) {
            // Capitalize first letter of valid parts (split by . or _)
            base = base.split(/([._])/).map(part => {
                if (part === '.' || part === '_') return part;
                return part.charAt(0).toUpperCase() + part.slice(1);
            }).join('');
        }

        if (config.useNumbers) {
            // Append a number
            if (style === 'PROFESSIONAL') {
                // Add simple 2 digit year or small number
                base += Math.floor(Math.random() * 90 + 10);
            } else {
                // Casual/Simple can have more random numbers
                base += Math.floor(Math.random() * 1000);
            }
        }

        // Entropy Estimation (crude)
        let entropy = 0;
        if (style === 'PROFESSIONAL') entropy = 35; // Common names are guessable
        if (style === 'SIMPLE') entropy = 45;
        if (style === 'CASUAL') entropy = 50;
        if (config.useNumbers) entropy += 10;
        if (config.capitalize) entropy += 2;

        let label = 'MEDIUM';
        if (entropy > 55) label = 'STRONG';
        if (entropy < 30) label = 'WEAK';

        return { value: base, entropy, label };
    }

    getCryptoRandomString(len, chars) {
        const array = new Uint32Array(len);
        window.crypto.getRandomValues(array);
        let result = '';
        for (let i = 0; i < len; i++) {
            result += chars[array[i] % chars.length];
        }
        return result;
    }

    getRandomItem(arr) {
        const array = new Uint32Array(1);
        window.crypto.getRandomValues(array);
        return arr[array[0] % arr.length];
    }

    calculateEntropy(len, poolSize) {
        const entropy = len * Math.log2(poolSize);
        let label = 'WEAK';
        if (entropy >= 60) label = 'STRONG';
        else if (entropy >= 28) label = 'MEDIUM';

        return { entropy, label };
    }
}

window.GeneratorEngine = new GeneratorEngine();
