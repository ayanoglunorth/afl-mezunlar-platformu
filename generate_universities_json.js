const fs = require('fs');

const content = fs.readFileSync('universities.csv', 'utf-8');
const lines = content.split('\n');

const data = {};
let currentUniv = null;
let currentFaculty = null;

// Helper to remove text in parentheses/brackets
function removeBrackets(text) {
    return text.replace(/\s*\([^)]*\)/g, '').trim();
}

// Helper to convert to Title Case (what user meant by 'camel case' for names)
function toTitleCase(str) {
    const lowercaseWords = ['ve', 'ile', 'veya', 'yahut'];
    return str.split(' ').map((word, index) => {
        if (!word) return '';
        
        // Handle hyphenated words like "Elektrik-Elektronik"
        return word.split('-').map((part, partIndex) => {
            if (!part) return '';
            
            let prefix = '';
            let suffix = '';
            let core = part;

            if (core.startsWith('(')) {
                prefix = '(';
                core = core.slice(1);
            }
            if (core.endsWith(')')) {
                suffix = ')';
                core = core.slice(0, -1);
            }

            if (!core) return part;

            const lower = core.toLocaleLowerCase('tr-TR');
            
            // Keep specific conjunctions lowercase unless they are the very first word
            if ((index > 0 || partIndex > 0) && lowercaseWords.includes(lower)) {
                return prefix + lower + suffix;
            }
            return prefix + lower.charAt(0).toLocaleUpperCase('tr-TR') + lower.slice(1) + suffix;
        }).join('-');
    }).join(' ');
}

for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Skip headers
    if (line.startsWith(';') && line.includes(';;;;;;;;;;;;;;;;;;;;;;;')) {
        const parts = line.split(';');
        let namePart = parts[1] ? parts[1].trim() : '';
        if (namePart === '' || namePart === 'PROGRAM ADI (2)') continue;
        
        // Remove brackets from everything
        namePart = removeBrackets(namePart);

        if (namePart.includes('ÜNİVERSİTESİ') || namePart.includes('ÜNİVERSİTE') || namePart === namePart.toUpperCase() && namePart.length > 5) {
            // Apply Title Case for universities
            currentUniv = toTitleCase(namePart);
            if (!data[currentUniv]) {
                data[currentUniv] = {};
            }
            currentFaculty = null; // reset faculty
        } else {
            // It's a faculty
            currentFaculty = toTitleCase(namePart);
            if (currentUniv && !data[currentUniv][currentFaculty]) {
                data[currentUniv][currentFaculty] = [];
            }
        }
    } else if (line.match(/^\d+;/)) {
        // It's a department (starts with a code)
        const parts = line.split(';');
        let deptName = parts[1] ? parts[1].trim() : '';
        if (deptName && currentUniv) {
            deptName = toTitleCase(deptName);
            
            if (!currentFaculty) {
                currentFaculty = 'Diğer';
                if (!data[currentUniv][currentFaculty]) {
                    data[currentUniv][currentFaculty] = [];
                }
            }
            // Add if not already present to avoid duplicates after bracket removal
            if (!data[currentUniv][currentFaculty].includes(deptName)) {
                data[currentUniv][currentFaculty].push(deptName);
            }
        }
    }
}

// Now sort the data
const sortedData = {};

const sortedUnivs = Object.keys(data).sort((a, b) => a.localeCompare(b, 'tr-TR'));

for (const univ of sortedUnivs) {
    sortedData[univ] = {};
    const faculties = data[univ];
    const sortedFaculties = Object.keys(faculties).sort((a, b) => a.localeCompare(b, 'tr-TR'));
    
    for (const fac of sortedFaculties) {
        sortedData[univ][fac] = faculties[fac].sort((a, b) => a.localeCompare(b, 'tr-TR'));
    }
}

fs.writeFileSync('src/lib/universities.json', JSON.stringify(sortedData, null, 2));
console.log('Successfully generated sorted src/lib/universities.json');
