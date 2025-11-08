// cypress/support/e2e.ts

// This line imports the file above so Cypress finds the command
import './commands'

// This block tells TypeScript about the new command's types
declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Custom command to log in a user via Supabase and cache the session.
       * @example cy.login('test@example.com', 'password123')
       */
      login(email: string, password: string): Chainable<void>;
    }
  }
}