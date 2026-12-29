-- Desi Race & Dice Hub (Kaudi & Chaupar) Core MySQL Schema

CREATE DATABASE IF NOT EXISTS desi_race CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE desi_race;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  app_source VARCHAR(32) NOT NULL DEFAULT 'desi_race',
  username VARCHAR(48) NOT NULL,
  avatar_id VARCHAR(32) NOT NULL DEFAULT 'avatar_01',
  coins INT UNSIGNED NOT NULL DEFAULT 1000,
  preferred_lang ENUM('en', 'hi', 'hinglish') NOT NULL DEFAULT 'hinglish',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_username (username),
  INDEX idx_users_app_source (app_source)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_game_stats (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  game_key ENUM('ludo', 'ashta', 'pachisi', 'moksha', 'vimaanam') NOT NULL,
  elo_rating INT NOT NULL DEFAULT 1000,
  wins INT UNSIGNED NOT NULL DEFAULT 0,
  losses INT UNSIGNED NOT NULL DEFAULT 0,
  win_streak INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_game (user_id, game_key),
  INDEX idx_leaderboard (game_key, elo_rating DESC, wins DESC),
  CONSTRAINT fk_stats_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS matches (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_key ENUM('ludo', 'ashta', 'pachisi', 'moksha', 'vimaanam') NOT NULL,
  mode ENUM('pass_and_play', 'vs_bot', 'private_room', 'quick_match') NOT NULL,
  config_json JSON NOT NULL,
  player_ids_json JSON NOT NULL,
  winner_id BIGINT UNSIGNED NULL,
  duration_sec INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_matches_game_created (game_key, created_at DESC),
  INDEX idx_matches_winner (winner_id),
  CONSTRAINT fk_matches_winner FOREIGN KEY (winner_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_inventory (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  item_type ENUM('board_theme', 'dice_skin', 'token_skin', 'badge') NOT NULL,
  item_key VARCHAR(64) NOT NULL,
  unlocked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_item (user_id, item_type, item_key),
  CONSTRAINT fk_inventory_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
