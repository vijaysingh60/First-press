CREATE TABLE `article_tags` (
	`article_id` integer NOT NULL,
	`tag_id` integer NOT NULL,
	PRIMARY KEY(`article_id`, `tag_id`)
);
--> statement-breakpoint
CREATE TABLE `articles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`cluster_key` text DEFAULT '' NOT NULL,
	`headline` text NOT NULL,
	`dek` text DEFAULT '' NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`why_it_matters` text DEFAULT '' NOT NULL,
	`category` text DEFAULT 'startups' NOT NULL,
	`story_type` text DEFAULT 'news' NOT NULL,
	`score` integer DEFAULT 0 NOT NULL,
	`card` text DEFAULT '{}' NOT NULL,
	`captions` text,
	`sources` text DEFAULT '[]' NOT NULL,
	`author` text DEFAULT 'FirstPress Desk' NOT NULL,
	`drafted_by` text DEFAULT 'none' NOT NULL,
	`draft_error` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	`published_at` integer,
	`published_by` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `articles_slug_unique` ON `articles` (`slug`);--> statement-breakpoint
CREATE INDEX `articles_status_idx` ON `articles` (`status`,`published_at`);--> statement-breakpoint
CREATE INDEX `articles_category_idx` ON `articles` (`category`,`published_at`);--> statement-breakpoint
CREATE TABLE `feed_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`source_id` text NOT NULL,
	`source_name` text NOT NULL,
	`url` text NOT NULL,
	`title` text NOT NULL,
	`summary` text DEFAULT '' NOT NULL,
	`content` text DEFAULT '' NOT NULL,
	`published_at` integer,
	`fetched_at` integer DEFAULT (unixepoch()) NOT NULL,
	`article_id` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `feed_items_url_unique` ON `feed_items` (`url`);--> statement-breakpoint
CREATE INDEX `feed_items_article_idx` ON `feed_items` (`article_id`);--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `social_posts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`article_id` integer NOT NULL,
	`network` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`scheduled_for` integer NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`external_id` text,
	`url` text,
	`error` text,
	`dry_run` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	`posted_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `social_posts_article_network_idx` ON `social_posts` (`article_id`,`network`);--> statement-breakpoint
CREATE INDEX `social_posts_due_idx` ON `social_posts` (`status`,`scheduled_for`);--> statement-breakpoint
CREATE TABLE `tags` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`kind` text DEFAULT 'topic' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tags_slug_unique` ON `tags` (`slug`);