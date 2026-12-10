# State Capital Quiz - Project Log

**Student:** ______________________________  
**Date:** November 21, 2026  
**AI assistant:** Codex  
**Project status:** Milestones 1-3 implemented

## Project summary
A browser-based game for practicing U.S. state capitals. Each round randomly selects 10 states. Players type each capital, see correct answers in green and incorrect answers in red, and get a score out of 10 at the end.

## Project log

**What was built:**

____________________________________________________________

____________________________________________________________

**Two things I learned:**

1. ________________________________________________________
2. ________________________________________________________

**One change I made myself:**

____________________________________________________________

____________________________________________________________

**My testing notes:** __________________________________________________________

**Next improvement I would make:** ______________________________________________

## Milestone record

- [x] Milestone 1: One highlighted state, typed answer, and color feedback.
- [x] Milestone 2: A random set of 10 unique states, asked one at a time.
- [x] Milestone 3: Final score shown with the completed map still visible.

## Summary of how the assistant responded

The assistant interviewed me one question at a time to clarify the quiz, then wrote the plan and roadmap. It built the app milestone by milestone, moved the files into the `cs191` folder, changed the map from boxes to state outlines, and explained the code in beginner-friendly language. It also asked short questions to check my understanding of the files, random selection, answer checking, and scoring. The assistant left manual testing instructions so I could try the app myself.

## Chat record (condensed)

| My request or decision | What the assistant did |
|---|---|
| I described a game that asks for the capital of the highlighted U.S. state. | Asked how guesses should be entered; I chose typing the capital. |
| I specified green feedback for correct answers, red for incorrect answers, and an overall score. | Clarified that the round should cover the states and show a final score. |
| I changed the round from all 50 states to 10 randomly selected states. | Updated the plan to describe a 10-state random round. |
| I asked for a plan and a roadmap with browser-testable milestones. | Created `plan.md` and `ROADMAP.md`; opened them in Chrome when asked. |
| I asked to build Milestone 1 only. | Built the first browser version with one highlighted state, typed input, and color feedback; gave manual test steps. |
| I asked to put the files in a `cs191` folder and open the code in Chrome. | Moved the project files and linked/opened the source files. |
| I asked to replace the boxes with an actual U.S. map outline. | Replaced the tile map with state outlines and highlighted the current state. |
| I asked to build Milestone 2 and explain the work simply. | Added 10 unique random states, one-by-one questions, persistent map colors, and manual test steps. |
| I asked for a beginner walkthrough and a quiz about the code. | Explained the files and answer flow, then quizzed me on the code one question at a time. |
| I asked to build Milestone 3. | Added a final score out of 10 and left the completed map visible. |
| I asked for this project log, a chat record, a response summary, and a PDF with an app screenshot at the end. | Prepared this log and the PDF deliverables. |

### Code-understanding quiz notes

- I first guessed `index.html` for the file containing the capital list; the assistant clarified that `index.html` lays out the page and `app.js` contains the quiz logic.
- I identified that `shuffle` randomizes the states.
- I explained that answer submission checks the capital and colors the state green or red.
- I identified that answer normalization ignores punctuation and capitalization.
- I explained that the score increases when the capital matches the state.
- I identified that the final score appears after all 10 states are answered.

## Screenshot

![Screenshot of the State Capital Quiz app](app-screenshot.png)



