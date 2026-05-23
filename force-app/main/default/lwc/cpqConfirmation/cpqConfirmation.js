import { LightningElement, api } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';

export default class CpqConfirmation extends NavigationMixin(LightningElement) {

    @api quoteId    = '';
    @api totalPrice = 0;

    get formattedTotal() {
        return '$' + (this.totalPrice || 0).toLocaleString('en-US');
    }

    // NavigationMixin navigates directly to the Quote record
    handleViewQuote() {
        this[NavigationMixin.Navigate]({
            type      : 'standard__recordPage',
            attributes: {
                recordId  : this.quoteId,
                actionName: 'view'
            }
        });
    }

    handleStartOver() {
        this.dispatchEvent(new CustomEvent('startover'));
    }
}