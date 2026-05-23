import { LightningElement, api, track } from 'lwc';

export default class CpqPricingSummary extends LightningElement {

    @api selectedItems = [];
    @api category = '';

    @track displayedTotal = 0;
    _animationFrame = null;
    _lastTotal = 0;

    get isEmpty()  { return !this.selectedItems || this.selectedItems.length === 0; }
    get hasItems() { return !this.isEmpty; }

    get lineItems() {
        return (this.selectedItems || []).map(p => ({
            ...p,
            formattedLineTotal: '$' + ((p.unitPrice || 0) * (p.quantity || 1))
                .toLocaleString('en-US', { minimumFractionDigits: 0 })
        }));
    }

    // Formatted display value — animates
    get formattedTotal() {
        return '$' + Math.round(this.displayedTotal)
            .toLocaleString('en-US', { minimumFractionDigits: 0 });
    }

    // Watch for selectedItems changes and animate
    renderedCallback() {
        const newTotal = (this.selectedItems || []).reduce(
            (sum, p) => sum + (p.unitPrice || 0) * (p.quantity || 1), 0
        );
        if (newTotal !== this._lastTotal) {
            this.animateTotal(this._lastTotal, newTotal);
            this._lastTotal = newTotal;
        }
    }

    animateTotal(from, to) {
        if (this._animationFrame) {
            cancelAnimationFrame(this._animationFrame);
        }
        const duration = 400;
        const start = performance.now();

        const step = (timestamp) => {
            const elapsed  = timestamp - start;
            const progress = Math.min(elapsed / duration, 1);
            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            this.displayedTotal = from + (to - from) * eased;

            if (progress < 1) {
                this._animationFrame = requestAnimationFrame(step);
            } else {
                this.displayedTotal = to;
            }
        };
        this._animationFrame = requestAnimationFrame(step);
    }

    disconnectedCallback() {
        if (this._animationFrame) {
            cancelAnimationFrame(this._animationFrame);
        }
    }
}