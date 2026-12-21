# Job Zako: setup in 8 steps

No programming needed. Takes about one hour the first time. Everything here is free.

## 1. Make a free GitHub account
Go to github.com and sign up. Use an email you check often, because GitHub emails you if the daily update fails.

## 2. Install GitHub Desktop
Download it from desktop.github.com and sign in with your new account. It is the easiest way to upload all the files, including the hidden `.github` folder that runs the daily update.

## 3. Put the project on GitHub
1. Unzip `JobZako-app.zip` to a folder, e.g. Documents/jobzako.
2. In GitHub Desktop: **File › Add local repository**, choose that folder. If it asks, click **create a repository**.
3. Name it exactly **jobzako**. Click **Publish repository** and **untick "Keep this code private"**. The app downloads the daily job list from this repository, so it must be public. It holds no personal data.

## 4. Add your GitHub name to the app
On github.com, open your **jobzako** repository, then `www/config.js`, then the pencil icon.
Replace `YOUR-GITHUB-NAME` with your GitHub user name. You can also set your support email and phone here.
Click **Commit changes**.

## 5. Let the daily update save its work
In the repository: **Settings › Actions › General › Workflow permissions**, choose **Read and write permissions**, then **Save**.

## 6. Run the first update
**Actions** tab › **Daily job update** › **Run workflow**. After a few minutes it shows a green tick.
Open `updater/last_run.txt` to see which sites worked. From now on it runs by itself every day at 6:00 am.

Some sites may show FAIL at first, for example if a site changed its design. Send me that file and I will fix it.

## 7. Get the app on your phone
**Actions** tab › **Build Android app** › the latest run with a green tick › at the bottom under **Artifacts**, download **JobZako-apk**.
Unzip it, send `app-debug.apk` to your Android phone, open it and allow "install unknown apps" when asked.
Every time you change the app files, GitHub builds a new APK by itself.

This test version is for you and your testers. For the Play Store we will build a signed version later ($25 Google account).

## 8. Day-to-day
- **Add an overseas job you have checked:** edit `updater/overseas_approved.json` on github.com. Copy the example block, fill it in, commit. It appears in the app after the next morning update, or straight away if you run the update by hand.
- **Add a county or other official site:** edit `updater/sources.json` and add a block with its jobs page.
- **Change words or colours:** ask me, then upload the changed files with GitHub Desktop (**Commit**, then **Push**).

## What is in version 1
Government jobs, overseas jobs, agency check, scam check, more job sites, disclaimer, English and Kiswahili, saved jobs, take-home pay calculator, report button.

Not yet (version 2): worker profiles, contact requests, company job posting and in-app donations. These need a secure database.
