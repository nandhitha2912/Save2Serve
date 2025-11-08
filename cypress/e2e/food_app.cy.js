describe('SmartPantry E2E Tests', () => {
  
  it('User can sign up', () => {
    cy.visit('http://localhost:5173/signup');
    cy.get('#email').type('testuser@gmail.com');
    cy.get('#password').type('password123');
    cy.get('#signup-btn').click();
    cy.contains('Verification email sent').should('be.visible');
  });

  it('User can log in after verification', () => {
    cy.visit('http://localhost:5173/login');
    cy.get('#email').type('testuser@gmail.com');
    cy.get('#password').type('password123');
    cy.get('#login-btn').click();
    cy.url().should('include', '/dashboard');
  });

  it('User can add a food item', () => {
    cy.get('#add-item').click();
    cy.get('#item-name').type('Milk');
    cy.get('#expiry-date').type('2025-11-10');
    cy.get('#save-item').click();
    cy.contains('Milk').should('be.visible');
  });

  it('User receives expiry notification', () => {
    cy.visit('http://localhost:5173/dashboard');
    cy.contains('Milk');
    cy.get('.notification').should('contain', 'Milk is about to expire');
  });
});
