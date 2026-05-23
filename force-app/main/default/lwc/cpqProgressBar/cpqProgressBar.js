import { LightningElement, api } from 'lwc';

export default class CpqProgressBar extends LightningElement {

    @api currentStep = 1;
    @api steps = [];

    /**
     * Derives display state for each step:
     *   complete  = step number < currentStep
     *   active    = step number === currentStep
     *   upcoming  = step number > currentStep
     */
    get stepsWithState() {
        return this.steps.map((label, index) => {
            const num = index + 1;
            const isComplete = num < this.currentStep;
            const isActive   = num === this.currentStep;

            return {
                number     : num,
                label      : label,
                isComplete : isComplete,
                circleClass: `step-circle ${isComplete ? 'complete' : isActive ? 'active' : 'upcoming'}`,
                labelClass : `step-label  ${isComplete ? 'complete' : isActive ? 'active' : 'upcoming'}`,
                lineClass  : `step-line   ${num === 1 ? 'hidden' : isComplete ? 'filled' : 'empty'}`
            };
        });
    }
}