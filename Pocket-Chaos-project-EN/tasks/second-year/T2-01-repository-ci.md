# 🏗️ Building the house the code will live in

**For:** a second-year student · **Roughly:** one week · *Card T2-01* · **This comes first:** nobody can start until it exists.

Sixteen people are going to work on the same project at once. Without shared rules and tools, within two weeks we'd have chaos (and not the good kind). Your challenge is to set up the repository so anyone in the club can clone it, get it running in five minutes and start working without stepping on anyone's toes.

**What we need:**
- A project that starts first time, with its folder structure already thought out (you'll find it in `docs/05`) and a README that explains how to actually install it.
- A shared code style that the tools check automatically.
- One important rule: physics, rules and scoring must not depend on the graphics. Make the project complain if anyone tries.
- Every time someone proposes a change, the tests, types and build are checked automatically, and nothing broken, or unreviewed by someone else, can be merged.
- A short guide to how we work: how branches are named, how commits are written and what a change proposal should include.
- Nobody can accidentally push a password or a key.

**It's your call how:** the specific tools are up to you. We suggest Vite, React, TypeScript, Vitest and GitHub Actions, but if you have a better idea, make the case at the meeting.

**You'll know it's right when…** a first-year student follows your README without asking you anything and sees the game on their screen in under five minutes. And when a change with a broken test can't be merged however hard someone tries.

**A tip:** don't install things "just in case". Each task will add what it needs.
