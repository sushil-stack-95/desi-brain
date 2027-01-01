-- Shared MySQL 8+ schema for App 1 (Desi Race) & App 2 (Desi Brain & Strategy Hub)
CREATE DATABASE IF NOT EXISTS desi_arena CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE desi_arena;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  app_source ENUM('app1_race', 'app2_brain', 'shared') NOT NULL DEFAULT 'app2_brain',
  username VARCHAR(48) NOT NULL,
  avatar_id VARCHAR(64) NOT NULL DEFAULT 'lotus-gold',
  coins INT UNSIGNED NOT NULL DEFAULT 100,
  preferred_lang ENUM('en', 'hinglish', 'hi') NOT NULL DEFAULT 'en',
  auth_provider ENUM('guest', 'google', 'phone') NOT NULL DEFAULT 'guest',
  external_auth_id VARCHAR(128) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_external_auth (auth_provider, external_auth_id),
  KEY idx_users_app_source (app_source)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_game_stats (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  game_key ENUM('chess', 'chaturanga_4p', 'navakankari', 'bagh_bakri', 'pallanguzhi', 'kaooa', 'ludo', 'ashta', 'moksha', 'pachisi', 'vimaanam') NOT NULL,
  elo_rating SMALLINT UNSIGNED NOT NULL DEFAULT 1200,
  wins INT UNSIGNED NOT NULL DEFAULT 0,
  losses INT UNSIGNED NOT NULL DEFAULT 0,
  draws INT UNSIGNED NOT NULL DEFAULT 0,
  win_streak INT UNSIGNED NOT NULL DEFAULT 0,
  best_streak INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_game (user_id, game_key),
  KEY idx_leaderboard (game_key, elo_rating DESC),
  CONSTRAINT fk_stats_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS matches (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  room_code VARCHAR(16) NULL,
  game_key ENUM('chess', 'chaturanga_4p', 'navakankari', 'bagh_bakri', 'pallanguzhi', 'kaooa', 'ludo', 'ashta', 'moksha', 'pachisi', 'vimaanam') NOT NULL,
  mode ENUM('pass_and_play', 'bot', 'private_room', 'casual_online', 'ranked_online') NOT NULL,
  config_json JSON NOT NULL,
  player_ids_json JSON NOT NULL,
  winner_id BIGINT UNSIGNED NULL,
  is_bot_match BOOLEAN NOT NULL DEFAULT FALSE,
  duration_sec INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_matches_game_created (game_key, created_at DESC),
  KEY idx_matches_winner (winner_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_inventory (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  item_type ENUM('theme', 'piece_pack', 'title_badge', 'ad_free_bundle') NOT NULL,
  item_key VARCHAR(64) NOT NULL,
  unlocked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_item (user_id, item_type, item_key),
  CONSTRAINT fk_inventory_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS early_access_signups (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(160) NOT NULL,
  app_source ENUM('desi_race', 'desi_brain', 'both') NOT NULL DEFAULT 'desi_race',
  platform VARCHAR(32) NOT NULL DEFAULT 'android',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_early_email_app (email, app_source)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_queries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  email VARCHAR(160) NOT NULL,
  category ENUM('bug', 'feature', 'feedback', 'other') NOT NULL DEFAULT 'feedback',
  message TEXT NOT NULL,
  app_source ENUM('desi_race', 'desi_brain') NOT NULL DEFAULT 'desi_race',
  status ENUM('open', 'resolved') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_queries_status_created (status, created_at DESC)
) ENGINE=InnoDB;
