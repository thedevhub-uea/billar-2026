# 🗄️ The club server

**For:** a second-year student keen on backend · **Roughly:** three or four weeks · *Card T2-18*

The game works perfectly without the Internet, but some players will want to take their progress to another computer, and in the future there will be leaderboards. For that we need a server on the club's machine that stores accounts and progress. Your challenge is to build it **secure and simple**.

**What we need:**
- User accounts: sign up, log in, log out and delete the account (with as little personal data as possible).
- Storing permanent progress (unlocks, achievements and records) and finished runs.
- Chips, with one golden rule: **the server never trusts a balance sent by the player**. It records every movement (you earned this many, you spent this many) and the balance is calculated from that. That way nobody can give themselves a million.
- Nobody can see or touch someone else's progress, and resending something by mistake doesn't duplicate anything.
- An admin panel to manage users.
- It can be brought up locally in a few steps, with a simple database for development and PostgreSQL for the real server.

**It's your call how:** the proposal is Django with Django REST Framework, because it's free and very complete. There's a first draft of the routes in `docs/05`.

**You'll know it's right when…** a teammate tries to cheat with Chips or read someone else's progress and can't.

**A tip:** you can start whenever you like, but there's no rush. The game must be fun before it needs syncing.
