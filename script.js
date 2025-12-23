// Script to visualize binary search on capacity to ship packages within D days

const packagesInput = document.getElementById('packagesInput');
const daysInput = document.getElementById('daysInput');
const startBtn = document.getElementById('startBtn');

const lowValue = document.getElementById('lowValue');
const midValue = document.getElementById('midValue');
const highValue = document.getElementById('highValue');

const stepsLog = document.getElementById('stepsLog');
const packagesContainer = document.getElementById('packagesContainer');

const prevStepBtn = document.getElementById('prevStepBtn');
const nextStepBtn = document.getElementById('nextStepBtn');

let packages = [];
let D = 0;

let low = 0, high = 0, mid = 0;

let steps = [];
let currentStepIndex = -1;

// Step format:
// {
//   low, high, mid, dayAssignments: [dayIndex for each package],
//   loadingStep: number (which package currently being assigned),
//   status: 'checking' | 'finished'
// }

function logStep(text) {
    const p = document.createElement('p');
    p.textContent = text;
    stepsLog.appendChild(p);
    stepsLog.scrollTop = stepsLog.scrollHeight;
}

function resetUI() {
    stepsLog.innerHTML = '';
    packagesContainer.innerHTML = '';
    lowValue.textContent = '';
    midValue.textContent = '';
    highValue.textContent = '';
    prevStepBtn.disabled = true;
    nextStepBtn.disabled = true;
    currentStepIndex = -1;
    steps = [];
}

function renderPackages(dayAssignments = [], currentLoadingIndex = -1) {
    packagesContainer.innerHTML = '';

    // dayAssignments is array with day number (0 based) assigned to package i or -1 if not assigned yet
    packages.forEach((weight, i) => {
        const box = document.createElement('div');
        box.classList.add('package-box');
        box.textContent = weight;
        if (dayAssignments.length > 0) {
    if (dayAssignments[i] === -1) {
        // Not assigned yet, default color
        box.className = 'package-box'; // reset classes
        box.style.backgroundColor = '#ccc';
    } else {
        // Remove any previous day classes first
        box.className = 'package-box';

        // Add class for the shipping day
        const dayClass = `day-${dayAssignments[i]}`;
        box.classList.add(dayClass);

        // Highlight current package being loaded with border
        if (i === currentLoadingIndex) {
            box.classList.add('current-day');
        }
    }
}


        if (i === currentLoadingIndex) {
            // Highlight the currently loading package with a shadow or scale
            box.style.transform = 'scale(1.15)';
        }

        packagesContainer.appendChild(box);
    });
}

function canShip(capacity, days) {
    // Try to assign packages day-wise with capacity limit
    // Return [boolean, dayAssignments array]

    let dayCount = 1;
    let currentLoad = 0;
    const dayAssignments = new Array(packages.length).fill(-1);

    for (let i = 0; i < packages.length; i++) {
        if (packages[i] > capacity) {
            // Cannot ship this package with current capacity
            return [false, []];
        }

        if (currentLoad + packages[i] > capacity) {
            dayCount++;
            currentLoad = 0;
        }

        if (dayCount > days) {
            return [false, []];
        }

        currentLoad += packages[i];
        dayAssignments[i] = dayCount - 1;
    }

    return [true, dayAssignments];
}

function buildSteps() {
    steps = [];
    let lowVal = Math.max(...packages);
    let highVal = packages.reduce((a,b) => a + b, 0);

    low = lowVal;
    high = highVal;

    while (low <= high) {
        mid = Math.floor((low + high) / 2);
        
        // Add step for current binary search range and mid
        steps.push({
            low,
            high,
            mid,
            dayAssignments: [],
            loadingStep: -1,
            status: 'binarySearchStart'
        });

        // Now simulate loading packages day by day with capacity=mid
        let dayCount = 1;
        let currentLoad = 0;
        let dayAssignments = new Array(packages.length).fill(-1);

        for (let i = 0; i < packages.length; i++) {
            // Step before loading this package
            steps.push({
                low,
                high,
                mid,
                dayAssignments: [...dayAssignments],
                loadingStep: i,
                status: 'loading'
            });

            if (packages[i] > mid) {
                // Can't ship this package, mark failed and break
                steps.push({
                    low,
                    high,
                    mid,
                    dayAssignments: [...dayAssignments],
                    loadingStep: i,
                    status: 'failed'
                });
                break;
            }

            if (currentLoad + packages[i] > mid) {
                dayCount++;
                currentLoad = 0;
            }

            if (dayCount > D) {
                // Can't ship in D days
                steps.push({
                    low,
                    high,
                    mid,
                    dayAssignments: [...dayAssignments],
                    loadingStep: i,
                    status: 'failed'
                });
                break;
            }

            currentLoad += packages[i];
            dayAssignments[i] = dayCount - 1;
        }

        // Add step showing the result of this mid attempt
        steps.push({
            low,
            high,
            mid,
            dayAssignments,
            loadingStep: -1,
            status: 'binarySearchResult'
        });

        let canShipResult = (dayCount <= D && packages.every((w, idx) => dayAssignments[idx] !== -1));
        if (canShipResult) {
            high = mid - 1;
        } else {
            low = mid + 1;
        }
    }
}

function updateUI(step) {
    lowValue.textContent = step.low;
    midValue.textContent = step.mid;
    highValue.textContent = step.high;

    if (step.status === 'loading') {
        renderPackages(step.dayAssignments, step.loadingStep);
        logStep(`Trying to assign package ${step.loadingStep + 1} (weight ${packages[step.loadingStep]}) on capacity ${step.mid}`);
    } else if (step.status === 'failed') {
        renderPackages(step.dayAssignments, step.loadingStep);
        logStep(`Failed to assign package ${step.loadingStep + 1} with capacity ${step.mid}. Need higher capacity.`);
    } else if (step.status === 'binarySearchStart') {
        renderPackages();
        logStep(`Binary Search Step: Trying capacity ${step.mid} with range [${step.low}, ${step.high}]`);
    } else if (step.status === 'binarySearchResult') {
        renderPackages(step.dayAssignments);
        let daysUsed = Math.max(...step.dayAssignments) + 1;
        let canShip = daysUsed <= D;
        if (canShip) {
            logStep(`Capacity ${step.mid} works! Ship in ${daysUsed} days. Narrowing high to ${step.mid - 1}.`);
        } else {
            logStep(`Capacity ${step.mid} too small. Need to increase low to ${step.mid + 1}.`);
        }
    }
}

startBtn.addEventListener('click', () => {
    resetUI();

    // Parse inputs
    try {
        packages = packagesInput.value.split(',').map(x => parseInt(x.trim())).filter(x => !isNaN(x) && x > 0);
        if (packages.length === 0) {
            alert('Please enter valid package weights (positive integers).');
            return;
        }

        D = parseInt(daysInput.value);
        if (isNaN(D) || D < 1) {
            alert('Please enter a valid number of days (minimum 1).');
            return;
        }

        // Build all steps for visualization
        buildSteps();

        if (steps.length === 0) {
            alert('No steps generated, check inputs.');
            return;
        }

        currentStepIndex = 0;
        updateUI(steps[currentStepIndex]);

        prevStepBtn.disabled = true;
        nextStepBtn.disabled = false;

    } catch (e) {
        alert('Invalid input format.');
    }
});

prevStepBtn.addEventListener('click', () => {
    if (currentStepIndex > 0) {
        currentStepIndex--;
        updateUI(steps[currentStepIndex]);
        nextStepBtn.disabled = false;
    }
    if (currentStepIndex === 0) {
        prevStepBtn.disabled = true;
    }
});

nextStepBtn.addEventListener('click', () => {
    if (currentStepIndex < steps.length - 1) {
        currentStepIndex++;
        updateUI(steps[currentStepIndex]);
        prevStepBtn.disabled = false;
    }
    if (currentStepIndex === steps.length - 1) {
        nextStepBtn.disabled = true;
    }
});
