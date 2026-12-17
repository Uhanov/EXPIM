# AI use

## Tools and models

- Codex was used as the implementation environment. The main agent implemented project setup, Vue interface, component integration, browser review, and final checks; its exact model identifier was not exposed in the available session metadata.
- The PDF text was extracted with macOS PDFKit via Swift because Poppler and Python PDF libraries were unavailable.
- The requested exact model choices were unavailable. The domain logic and final review used the nearest supported `gpt-6.3-astra` model; data and documentation tasks used the nearest supported `gpt-6-luna` model. Reasoning effort was set to high. The data agent implemented persistence and state integration; the domain agent implemented FIFO and reports; the documentation agent wrote acceptance, architecture, SQL, and operations documents. The requested separate frontend agent was not used; the main agent implemented and integrated the UI.

## Work and review

The domain agent implemented pure TypeScript calculations and three business checks. The data agent implemented the JSON seed, localStorage repository, and reactive integration. The documentation agent prepared `docs/`. The main agent integrated the UI and generated shadcn-vue components, ran the checks, and exercised the app in Chrome. The first integrated TypeScript check caught one unused chart import; it was removed, after which typecheck and production build passed. A browser form issue caused numeric input to be converted before validation; the field was changed to text with numeric input mode, and the form was rechecked. Do not attribute manual verification to the candidate unless it was performed by them.

## Candidate statement

Before submission, the candidate should add a short account of any decisions they made or personally reviewed, and any AI errors they observed and corrected. No such findings are recorded here until verified.
