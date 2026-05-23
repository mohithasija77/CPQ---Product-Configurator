@isTest
private class CpqConfiguratorTest {

    @TestSetup
    static void setupTestData() {
        Product2 p1 = new Product2(Name='CRM Starter',   Family='CRM Suite',      IsActive=true, ProductCode='CRM-001');
        Product2 p2 = new Product2(Name='CRM Enterprise', Family='CRM Suite',      IsActive=true, ProductCode='CRM-002');
        Product2 p3 = new Product2(Name='Basic Support',  Family='Support Package', IsActive=true, ProductCode='SUP-001');
        insert new List<Product2>{ p1, p2, p3 };

        Id stdPb = Test.getStandardPricebookId();
        insert new List<PricebookEntry>{
            new PricebookEntry(Pricebook2Id=stdPb, Product2Id=p1.Id, UnitPrice=299, IsActive=true),
            new PricebookEntry(Pricebook2Id=stdPb, Product2Id=p2.Id, UnitPrice=899, IsActive=true),
            new PricebookEntry(Pricebook2Id=stdPb, Product2Id=p3.Id, UnitPrice=199, IsActive=true)
        };

        Account a = new Account(Name='Test Account');
        insert a;
        insert new Opportunity(
            Name      = 'Test Opp',
            AccountId = a.Id,
            StageName = 'Prospecting',
            CloseDate = Date.today().addDays(30)
        );
    }

    // ─── Helper: build JSON string for line items ──────────────
    static String buildLineItemsJson(List<Product2> products, Decimal qty, Decimal price) {
        List<Map<String, Object>> items = new List<Map<String, Object>>();
        for (Product2 p : products) {
            items.add(new Map<String, Object>{
                'productId' => p.Id,
                'quantity'  => qty,
                'unitPrice' => price
            });
        }
        return JSON.serialize(items);
    }

    // ─── CpqProductController tests ───────────────────────────

    @isTest
    static void testGetProductFamilies_returnsDistinctFamilies() {
        Test.startTest();
        List<String> families = CpqProductController.getProductFamilies();
        Test.stopTest();

        System.assertNotEquals(0, families.size(), 'Should return at least one family');
        System.assert(families.contains('CRM Suite'), 'CRM Suite should be present');
        System.assert(families.contains('Support Package'), 'Support Package should be present');
    }

    @isTest
    static void testGetProductsByFamily_returnsCRMProducts() {
        Test.startTest();
        List<CpqProductController.ProductWrapper> products =
            CpqProductController.getProductsByFamily('CRM Suite');
        Test.stopTest();

        System.assertEquals(2, products.size(), 'Should return 2 CRM products');
        System.assertEquals('CRM Starter', products[0].name, 'First product should be CRM Starter');
    }

    @isTest
    static void testGetProductsByFamily_emptyForUnknownFamily() {
        Test.startTest();
        List<CpqProductController.ProductWrapper> products =
            CpqProductController.getProductsByFamily('Nonexistent Family');
        Test.stopTest();

        System.assertEquals(0, products.size(), 'Should return empty list for unknown family');
    }

    // ─── CpqQuoteController tests ──────────────────────────────

    @isTest
    static void testCreateQuote_success() {
        Opportunity opp = [SELECT Id FROM Opportunity LIMIT 1];
        Product2 p = [SELECT Id FROM Product2 WHERE ProductCode = 'CRM-001' LIMIT 1];

        String json = buildLineItemsJson(
            new List<Product2>{ p }, 2, 299
        );

        Test.startTest();
        String quoteId = CpqQuoteController.createQuote(opp.Id, json);
        Test.stopTest();

        System.assertNotEquals(null, quoteId, 'Quote ID should be returned');
        Quote q = [SELECT Id, Status, OpportunityId FROM Quote WHERE Id = :quoteId];
        System.assertEquals('Draft', q.Status,        'Quote status should be Draft');
        System.assertEquals(opp.Id,   q.OpportunityId, 'Quote should link to Opportunity');

        List<QuoteLineItem> qlis = [SELECT Quantity FROM QuoteLineItem WHERE QuoteId = :quoteId];
        System.assertEquals(1, qlis.size(),      'Should have 1 line item');
        System.assertEquals(2, qlis[0].Quantity, 'Quantity should be 2');
    }

    @isTest
    static void testCreateQuote_multipleLineItems() {
        Opportunity opp = [SELECT Id FROM Opportunity LIMIT 1];
        List<Product2> products = [SELECT Id FROM Product2 WHERE Family = 'CRM Suite'];

        String json = buildLineItemsJson(products, 1, 299);

        Test.startTest();
        String quoteId = CpqQuoteController.createQuote(opp.Id, json);
        Test.stopTest();

        List<QuoteLineItem> qlis = [SELECT Id FROM QuoteLineItem WHERE QuoteId = :quoteId];
        System.assertEquals(products.size(), qlis.size(), 'Line item count should match');
    }

    @isTest
    static void testCreateQuote_emptyLineItemsThrows() {
        Opportunity opp = [SELECT Id FROM Opportunity LIMIT 1];

        Test.startTest();
        try {
            CpqQuoteController.createQuote(opp.Id, '[]');
            System.assert(false, 'Should have thrown an exception');
        } catch (AuraHandledException e) {
            System.assert(e.getMessage() != null, 'Exception should have a message');
        }
        Test.stopTest();
    }

    @isTest
    static void testGetOpenOpportunities_returnsResults() {
        Test.startTest();
        List<CpqQuoteController.OpportunityOption> opts =
            CpqQuoteController.getOpenOpportunities();
        Test.stopTest();

        System.assertNotEquals(0, opts.size(), 'Should return at least one opportunity');
        System.assertNotEquals(null, opts[0].name, 'Name should not be null');
    }
}