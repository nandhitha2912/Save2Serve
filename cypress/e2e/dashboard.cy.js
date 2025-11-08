// cypress/e2e/dashboard.cy.ts

describe("Dashboard", () => {
  // Use a test user for all tests in this block
  const TEST_USER_EMAIL = "test@example.com";
  const TEST_USER_PASSWORD = "password123";

  context("Authentication", () => {
    it("should show the 'Please sign in' message if the user is not logged in", () => {
      // Visit the page without logging in
      cy.visit("/");
      cy.contains("Please sign in to view your pantry").should("be.visible");
      cy.get(".items-grid").should("not.exist");
    });

    it("should display the dashboard and load items when logged in", () => {
      cy.login(TEST_USER_EMAIL, TEST_USER_PASSWORD);
      cy.visit("/");

      cy.contains("Food Pantry").should("be.visible");
      cy.get('[data-cy="add-item-button"]').should("be.visible");
      cy.get('[data-cy="view-requests-button"]').should("be.visible");

      // Wait for items to load
      cy.get(".items-grid").should("be.visible");
    });
  });

  context("Dashboard Modals (Logged In)", () => {
    beforeEach(() => {
      // Log in and visit the dashboard before each test
      cy.login(TEST_USER_EMAIL, TEST_USER_PASSWORD);
      cy.visit("/");
      cy.get(".items-grid").should("be.visible"); // Wait for page to be ready
    });

    it("should open and close the 'Add Food Item' modal", () => {
      cy.get('[data-cy="add-item-button"]').click();
      
      // The modal is now visible
      cy.get('[role="dialog"]').should("be.visible").contains("Add Food Item");
      
      // Find the cancel button and click it
      cy.get('[role="dialog"]').contains("button", "Cancel").click();
      
      // The modal should be gone
      cy.get('[role="dialog"]').should("not.exist");
    });

    it("should open and close the 'Request an Item' modal", () => {
      cy.get('[data-cy="request-item-button"]').click();
      cy.get('[role="dialog"]').should("be.visible").contains("Request an Item");
      cy.get('[role="dialog"]').contains("button", "Cancel").click();
      cy.get('[role="dialog"]').should("not.exist");
    });

    it("should open and close the 'View Requests' modal", () => {
      cy.get('[data-cy="view-requests-button"]').click();
      cy.get('[role="dialog"]').should("be.visible").contains("Open Food Requests");
      cy.get('[role="dialog"]').contains("button", "Close").click();
      cy.get('[role="dialog"]').should("not.exist");
    });
  });

  context("Core User Flows (Add & Delete Item)", () => {
    // We use a unique name for the item to avoid conflicts
    const newItemName = `Cypress Test Item ${Date.now()}`;

    beforeEach(() => {
      cy.login(TEST_USER_EMAIL, TEST_USER_PASSWORD);
      cy.visit("/");
      cy.get(".items-grid").should("be.visible");
    });

    it("should allow a user to add a new food item and then delete it", () => {
      // --- 1. ADD THE ITEM ---
      cy.get('[data-cy="add-item-button"]').click();
      
      cy.get('[role="dialog"]').should("be.visible");
      
      cy.get('[data-cy="add-item-name"]').type(newItemName);
      cy.get('[data-cy="add-item-expiry"]').type("2099-12-31");
      cy.get('[data-cy="add-item-submit"]').click();
      
      // Modal closes and success toast appears
      cy.get('[role="dialog"]').should("not.exist");
      cy.contains("Food item added successfully!");
      
      // The new item is now in the grid
      cy.get(".items-grid").contains(newItemName).should("be.visible");
      
      // --- 2. DELETE THE ITEM ---
      // We find the card for our new item, then find its delete button
      // You'll need to add data-cy="delete-button" to your FoodItemCard
      cy.contains(newItemName)
        .closest('[data-cy^="food-item-card-"]') // Assuming data-cy="food-item-card-123"
        .find('[data-cy="delete-button"]')
        .click();
        
      // The delete/waste modal opens
      cy.get('[role="dialog"]').should("be.visible").contains("Track Item Disposal");
      
      // Click the "Wasted" button
      cy.get('[role="dialog"]').contains("button", "Wasted").click();
      
      // The modal closes and the item is gone
      cy.get('[role="dialog"]').should("not.exist");
      cy.contains(newItemName).should("not.exist");
    });
  });
});