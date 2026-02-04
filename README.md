# diceWise

Small Ruby on Rails and React app to simulate rolling D6 dice, with user authentication and persistent, user-specific roll history.

## Features
- User registration and login (Devise)
- PostgreSQL database for persistence
- Each user's roll history is saved and only visible to them
- React frontend for advanced dice rolling (Age of Sigmar style)

## Quick start

1. **Install Ruby, Bundler, Rails, and PostgreSQL.**
   - Ensure PostgreSQL is running and you know your username/password (default: `postgres`/`diceWise`).

2. **Install gems:**
   ```bash
   bundle install
   ```

3. **Configure the database:**
   - Edit `config/database.yml` if your PostgreSQL credentials differ.
   - Create and migrate the database:
   ```bash
   rails db:create db:migrate
   ```

4. **Set up Devise authentication:**
   - Devise is already installed and the User model is generated.
   - (Optional) To customize authentication views:
   ```bash
   rails generate devise:views
   ```

5. **Start the Rails server:**
    ```npm run build:watch
    bundle exec rails server
    ```

6. **Open the app:**
   - Visit http://localhost:3000
   - Register or log in to use the dice roller and see your personal roll history.

## Files and Structure
- `app/controllers/dice_controller.rb` — controller with `index` and `roll` actions (JSON)
- `app/views/dice/index.html.erb` — simple UI to request rolls
- `config/routes.rb` — root and `dice/roll` route
- `app/models/user.rb` — Devise User model
- `Gemfile` — includes Rails, pg, devise
- `config/database.yml` — PostgreSQL config

## Notes
- The `roll` action accepts an optional `count` param (integer). It returns a JSON payload with `rolls` and `total`.
- Each user's roll history is private and persistent.
- This README assumes you will run `rails new .` to populate the rest of the Rails app skeleton.
