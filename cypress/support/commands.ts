// cypress/support/commands.ts

// 1. IMPORT YOUR SUPABASE CLIENT
import { supabase } from "../../src/app/supabase"; 
// 2. IMPORT THE TYPES FROM SUPABASE
import { AuthResponse } from "@supabase/supabase-js";

Cypress.Commands.add("login", (email, password) => {
  cy.session(
    `user-${email}`,
    () => {
      // This runs only once to create the session
      const signInPromise = supabase.auth.signInWithPassword({ email, password });
      
      // 3. EXPLICITLY TYPE THE 'response'
      cy.wrap(signInPromise).then((response: AuthResponse) => { 
        const { data, error } = response; // This line will now work

        if (error) {
          throw new Error(error.message);
        }
        if (!data.session) {
          throw new Error("No session data returned from login");
        }
        
        // Manually set the session in local storage for the test
        const sessionString = JSON.stringify(data.session);
        window.localStorage.setItem('sb-auth-token', sessionString); 
      });
    },
    {
      validate() {
        // Check if the session is still valid
        const sessionString = window.localStorage.getItem('sb-auth-token');
        expect(sessionString).to.not.be.null;
      },
      cacheAcrossSpecs: true,
    }
  );
});