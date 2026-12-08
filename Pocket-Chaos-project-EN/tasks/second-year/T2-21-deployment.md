# 🌍 Publishing the game on the club server

**For:** a second-year student with authorised access to the server · **Roughly:** a couple of weeks · *Card T2-21*

Here comes the big moment: anyone can play Pocket Chaos by going to a club web address. But that server also hosts other projects, so it has to be done carefully: our game mustn't get in anyone's way, it must be protected and, if something goes wrong, we must be able to roll back.

**Before touching anything:** talk to whoever runs the server. Write down together what resources it has, what's installed and what other services run there, and get their **written permission**. Without that, nothing gets deployed.

**What we need:**
- The game reachable at its web address with a secure connection (free HTTPS with Let's Encrypt).
- The game server running stably, with limits so it doesn't eat the machine.
- Passwords and keys kept out of the code, the database not exposed to the Internet and debug mode switched off.
- Daily database backups and, very importantly, having tried at least once to **restore** one.
- A way to publish new versions with approval and to go back to the previous one if something breaks.
- The list of licences for everything we use.

**You'll know it's right when…** someone else in the club can follow your guide and repeat the deployment without asking you, and when you've restored a backup on a clean computer.
