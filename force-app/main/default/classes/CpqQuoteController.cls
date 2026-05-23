public with sharing class CpqQuoteController {

    /**
     * Accepts lineItems as a JSON string to avoid
     * Apex wrapper class deserialization issues with LWC numbers.
     */
    @AuraEnabled
    public static String createQuote(
        String opportunityId,
        String lineItemsJson
    ) {
        Savepoint sp = Database.setSavepoint();
        try {

            // 1. Parse JSON manually — bypasses Integer/Decimal mismatch entirely
            List<Object> rawItems = (List<Object>) JSON.deserializeUntyped(lineItemsJson);

            if (rawItems == null || rawItems.isEmpty()) {
                throw new AuraHandledException('No line items provided.');
            }

            // 2. Get pricebook from Opportunity, fallback to standard
            Opportunity opp = [
                SELECT Id, Pricebook2Id
                FROM Opportunity
                WHERE Id = :opportunityId
                LIMIT 1
            ];

            Id pricebookId;
            if (Test.isRunningTest()) {
                pricebookId = Test.getStandardPricebookId();
            } else if (opp.Pricebook2Id != null) {
                pricebookId = opp.Pricebook2Id;
            } else {
                pricebookId = [
                    SELECT Id FROM Pricebook2
                    WHERE IsStandard = true
                    AND IsActive = true
                    LIMIT 1
                ].Id;
            }

            // 3. Extract product IDs from parsed JSON
            Set<Id> productIds = new Set<Id>();
            for (Object item : rawItems) {
                Map<String, Object> li = (Map<String, Object>) item;
                String pid = (String) li.get('productId');
                if (pid == null) {
                    throw new AuraHandledException('A product is missing an ID.');
                }
                productIds.add((Id) pid);
            }

            // 4. Bulk fetch PricebookEntries
            Map<Id, Id> productToPbeId = new Map<Id, Id>();
            for (PricebookEntry pbe : [
                SELECT Id, Product2Id
                FROM PricebookEntry
                WHERE Product2Id IN :productIds
                AND Pricebook2Id = :pricebookId
                AND IsActive = true
            ]) {
                productToPbeId.put(pbe.Product2Id, pbe.Id);
            }

            // 5. Fallback to standard pricebook if needed
            if (productToPbeId.size() < productIds.size()) {
                List<Pricebook2> stdPbs = [
                    SELECT Id FROM Pricebook2
                    WHERE IsStandard = true AND IsActive = true LIMIT 1
                ];
                if (!stdPbs.isEmpty() && stdPbs[0].Id != pricebookId) {
                    Id stdPbId = stdPbs[0].Id;
                    for (PricebookEntry pbe : [
                        SELECT Id, Product2Id
                        FROM PricebookEntry
                        WHERE Product2Id IN :productIds
                        AND Pricebook2Id = :stdPbId
                        AND IsActive = true
                    ]) {
                        if (!productToPbeId.containsKey(pbe.Product2Id)) {
                            productToPbeId.put(pbe.Product2Id, pbe.Id);
                        }
                    }
                    pricebookId = stdPbId;
                }
            }

            // 6. Create Quote
            Quote q = new Quote(
                Name           = 'CPQ Quote — ' + System.now().format('dd/MM/yyyy HH:mm'),
                OpportunityId  = opportunityId,
                Pricebook2Id   = pricebookId,
                Status         = 'Draft',
                ExpirationDate = Date.today().addDays(30)
            );
            insert q;

            // 7. Create QuoteLineItems from parsed JSON
            List<QuoteLineItem> qlis = new List<QuoteLineItem>();
            for (Object item : rawItems) {
                Map<String, Object> li = (Map<String, Object>) item;
                Id pid       = (Id)      (String) li.get('productId');
                Decimal qty  = (Decimal) li.get('quantity');
                Decimal price= (Decimal) li.get('unitPrice');

                qlis.add(new QuoteLineItem(
                    QuoteId          = q.Id,
                    Product2Id       = pid,
                    PricebookEntryId = productToPbeId.get(pid),
                    Quantity         = qty.intValue(),
                    UnitPrice        = price
                ));
            }
            insert qlis;

            return q.Id;

        } catch (AuraHandledException e) {
            Database.rollback(sp);
            throw e;
        } catch (Exception e) {
            Database.rollback(sp);
            throw new AuraHandledException('Quote creation failed: ' + e.getMessage());
        }
    }

    @AuraEnabled(cacheable=true)
    public static List<OpportunityOption> getOpenOpportunities() {
        try {
            List<OpportunityOption> opts = new List<OpportunityOption>();
            for (Opportunity o : [
                SELECT Id, Name, StageName
                FROM Opportunity
                WHERE IsClosed = false
                ORDER BY CloseDate ASC
                LIMIT 50
            ]) {
                opts.add(new OpportunityOption(o.Id, o.Name, o.StageName));
            }
            return opts;
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

    public class OpportunityOption {
        @AuraEnabled public String id;
        @AuraEnabled public String name;
        @AuraEnabled public String stage;
        public OpportunityOption(String id, String name, String stage) {
            this.id    = id;
            this.name  = name;
            this.stage = stage;
        }
    }
}