import { LightningElement, api, wire, track } from 'lwc';
import getOpenOpportunities from '@salesforce/apex/CpqQuoteController.getOpenOpportunities';
import createQuote from '@salesforce/apex/CpqQuoteController.createQuote';

export default class CpqQuoteReview extends LightningElement {

    @api selectedItems = [];
    @api category = '';

    @track selectedOpportunityId = '';
    @track opportunityOptions = [];
    @track isGenerating = false;
    @track showOppError = false;

    @wire(getOpenOpportunities)
    wiredOpps({ data }) {
        if (data) {
            this.opportunityOptions = data.map(o => ({
                label: `${o.name} (${o.stage})`,
                value: o.id
            }));

            if (data.length === 1) {
                this.selectedOpportunityId = data[0].id;
            }
        }
    }

    get reviewItems() {
        return (this.selectedItems || []).map(p => ({
            ...p,
            formattedUnitPrice: '$' + (p.unitPrice || 0).toLocaleString('en-US'),
            formattedLineTotal: '$' + ((p.unitPrice || 0) * (p.quantity || 1)).toLocaleString('en-US')
        }));
    }

    get formattedTotal() {
        const total = (this.selectedItems || []).reduce(
            (sum, p) => sum + (p.unitPrice || 0) * (p.quantity || 1),
            0
        );
        return '$' + total.toLocaleString('en-US');
    }

    get generateLabel() {
        return this.isGenerating ? 'Generating...' : 'Generate Quote';
    }

    handleOpportunityChange(event) {
        this.selectedOpportunityId = event.detail.value;
        this.showOppError = false;
    }

    handleGenerateQuote() {
        if (!this.selectedOpportunityId) {
            this.showOppError = true;
            return;
        }

        const lineItems = (this.selectedItems || []).map(p => ({
            productId: p.productId || p.Product2Id || p.Id,
            quantity: p.quantity || 1,
            unitPrice: p.unitPrice || 0
        }));

        console.log('FINAL LINE ITEMS:', JSON.stringify(lineItems));

        this.isGenerating = true;

      createQuote({
    opportunityId: this.selectedOpportunityId,
    lineItemsJson: JSON.stringify(lineItems)
})
        .then(quoteId => {
            this.isGenerating = false;
            this.dispatchEvent(new CustomEvent('quotegenerated', {
                detail: { quoteId }
            }));
        })
        .catch(error => {
            this.isGenerating = false;
            console.error(error);
            this.dispatchEvent(new CustomEvent('quoteerror', {
                detail: { message: error.body?.message || 'Quote creation failed' }
            }));
        });
    }

    handleBack() {
        this.dispatchEvent(new CustomEvent('backclicked'));
    }
}