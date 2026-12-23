-- Moksha CRM: MySQL 8.4 LTS. Una base con tablas real_, demo_, access_ y google_.
-- Ejecutar con mysql:init. No contiene datos ni credenciales.

CREATE TABLE IF NOT EXISTS `real_clients` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` LONGTEXT NOT NULL,
  `cedula` VARCHAR(255) DEFAULT (''),
  `phone` LONGTEXT DEFAULT (''),
  `email` VARCHAR(255) DEFAULT (''),
  `birth_date` LONGTEXT DEFAULT (''),
  `occupation` LONGTEXT DEFAULT (''),
  `first_contact_date` LONGTEXT DEFAULT (''),
  `interests` LONGTEXT DEFAULT (''),
  `observations` LONGTEXT DEFAULT (''),
  `created_at` LONGTEXT DEFAULT (CURRENT_TIMESTAMP),
  PRIMARY KEY (`id`),
  UNIQUE KEY `real_clients_idx0` ((NULLIF(LOWER(email),''))),
  UNIQUE KEY `real_clients_idx1` ((NULLIF(cedula,'')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_events` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `title` LONGTEXT NOT NULL,
  `category` LONGTEXT NOT NULL,
  `activity_type` LONGTEXT DEFAULT (''),
  `start_time` LONGTEXT NOT NULL,
  `end_time` LONGTEXT NOT NULL,
  `location` LONGTEXT DEFAULT (''),
  `address` LONGTEXT DEFAULT (''),
  `price` BIGINT DEFAULT 0,
  `reservation` BIGINT DEFAULT 0,
  `capacity` BIGINT NOT NULL,
  `status` LONGTEXT DEFAULT ('Confirmado'),
  `notes` LONGTEXT DEFAULT (''),
  `google_event_id` LONGTEXT,
  `legacy_post_id` BIGINT,
  `kind` LONGTEXT DEFAULT ('event'),
  `modality` LONGTEXT DEFAULT ('Presencial'),
  `description` LONGTEXT DEFAULT (''),
  `includes` LONGTEXT DEFAULT (''),
  `recommendations` LONGTEXT DEFAULT (''),
  `preparation` LONGTEXT DEFAULT (''),
  `bring` LONGTEXT DEFAULT (''),
  `activities_json` LONGTEXT DEFAULT ('[]'),
  `facilitators_json` LONGTEXT DEFAULT ('[]'),
  `contraindications_json` LONGTEXT DEFAULT ('[]'),
  `series_id` BIGINT,
  `sequence_no` BIGINT,
  `is_exception` BIGINT DEFAULT 0,
  `locked_at` LONGTEXT,
  PRIMARY KEY (`id`),
  CHECK(price>=0),
  CHECK(reservation>=0),
  CHECK(capacity>0),
  UNIQUE KEY `real_events_idx0` (`series_id`,`sequence_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_tickets` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `client_id` BIGINT NOT NULL,
  `activity_type` LONGTEXT NOT NULL,
  `total_classes` BIGINT NOT NULL,
  `remaining_classes` BIGINT NOT NULL,
  `start_date` LONGTEXT NOT NULL,
  `expiry_date` LONGTEXT NOT NULL,
  `status` LONGTEXT DEFAULT ('active'),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`client_id`) REFERENCES `real_clients` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_enrollments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `event_id` BIGINT NOT NULL,
  `client_id` BIGINT NOT NULL,
  `price` BIGINT NOT NULL,
  `attended` BIGINT DEFAULT 0,
  `attended_at` LONGTEXT,
  `notes` LONGTEXT DEFAULT (''),
  `contacted` BIGINT DEFAULT 0,
  `ticket_id` BIGINT,
  `base_price` BIGINT,
  `price_responsible` LONGTEXT DEFAULT (''),
  `price_reason` LONGTEXT DEFAULT (''),
  `status` LONGTEXT DEFAULT ('active'),
  `removed_at` LONGTEXT,
  `removed_reason` LONGTEXT DEFAULT (''),
  `attendance_status` LONGTEXT DEFAULT ('registered'),
  `settlement` LONGTEXT DEFAULT (''),
  PRIMARY KEY (`id`),
  CHECK(price>=0),
  FOREIGN KEY (`ticket_id`) REFERENCES `real_tickets` (`id`),
  FOREIGN KEY (`client_id`) REFERENCES `real_clients` (`id`),
  FOREIGN KEY (`event_id`) REFERENCES `real_events` (`id`),
  UNIQUE KEY `real_enrollments_idx0` (`event_id`,`client_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_payments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `enrollment_id` BIGINT NOT NULL,
  `amount` BIGINT NOT NULL,
  `date` LONGTEXT NOT NULL,
  `method` LONGTEXT NOT NULL,
  `note` LONGTEXT DEFAULT (''),
  `responsible` LONGTEXT DEFAULT (''),
  `recorded_by` LONGTEXT DEFAULT (''),
  `recorded_key` LONGTEXT DEFAULT (''),
  `updated_by` LONGTEXT DEFAULT (''),
  `updated_at` LONGTEXT,
  `event_id_at_payment` BIGINT,
  PRIMARY KEY (`id`),
  CHECK(amount>0),
  FOREIGN KEY (`enrollment_id`) REFERENCES `real_enrollments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_participations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `client_id` BIGINT,
  `event_date` LONGTEXT,
  `activity_type` LONGTEXT,
  `event_name` LONGTEXT,
  `notes` LONGTEXT,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`client_id`) REFERENCES `real_clients` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_reminders` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `client_id` BIGINT,
  `reminder_date` LONGTEXT NOT NULL,
  `message` LONGTEXT NOT NULL,
  `status` LONGTEXT DEFAULT ('pending'),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`client_id`) REFERENCES `real_clients` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_settings` (
  `key` VARCHAR(255) NOT NULL,
  `value` LONGTEXT NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_legacy_archive` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `imported_at` LONGTEXT DEFAULT (CURRENT_TIMESTAMP),
  `payload` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_activity_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `actor_id` BIGINT,
  `actor_name` LONGTEXT NOT NULL,
  `actor_username` LONGTEXT NOT NULL,
  `action` LONGTEXT NOT NULL,
  `entity` LONGTEXT NOT NULL DEFAULT (''),
  `entity_id` LONGTEXT DEFAULT (''),
  `summary` LONGTEXT NOT NULL,
  `details` LONGTEXT NOT NULL DEFAULT ('{}'),
  `created_at` VARCHAR(255) NOT NULL,
  `actor_key` LONGTEXT NOT NULL DEFAULT (''),
  PRIMARY KEY (`id`),
  KEY `real_activity_log_idx0` (`actor_id`),
  KEY `real_activity_log_idx1` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_payment_revisions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `payment_id` BIGINT NOT NULL,
  `before_json` LONGTEXT NOT NULL,
  `after_json` LONGTEXT NOT NULL,
  `reason` LONGTEXT NOT NULL,
  `actor_name` LONGTEXT NOT NULL,
  `actor_key` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`payment_id`) REFERENCES `real_payments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_enrollment_history` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `enrollment_id` BIGINT NOT NULL,
  `kind` LONGTEXT NOT NULL,
  `from_event_id` BIGINT,
  `to_event_id` BIGINT,
  `before_json` LONGTEXT NOT NULL,
  `after_json` LONGTEXT NOT NULL,
  `reason` LONGTEXT NOT NULL,
  `responsible` LONGTEXT DEFAULT (''),
  `actor_name` LONGTEXT NOT NULL,
  `actor_key` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`to_event_id`) REFERENCES `real_events` (`id`),
  FOREIGN KEY (`from_event_id`) REFERENCES `real_events` (`id`),
  FOREIGN KEY (`enrollment_id`) REFERENCES `real_enrollments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_activity_catalog` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `kind` LONGTEXT NOT NULL,
  `label` VARCHAR(255) COLLATE utf8mb4_0900_as_ci NOT NULL,
  `color` LONGTEXT NOT NULL,
  `active` BIGINT NOT NULL DEFAULT 1,
  `aliases_json` LONGTEXT NOT NULL DEFAULT ('[]'),
  PRIMARY KEY (`id`),
  CHECK(kind IN ('category','technique')),
  UNIQUE KEY `real_activity_catalog_idx0` (`label`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_session_series` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `title` LONGTEXT NOT NULL,
  `config_json` LONGTEXT NOT NULL,
  `active` BIGINT DEFAULT 1,
  `next_date` LONGTEXT NOT NULL,
  `next_sequence` BIGINT DEFAULT 0,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_event_templates` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` LONGTEXT NOT NULL,
  `kind` LONGTEXT NOT NULL,
  `config_json` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_facilitators` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `bio` LONGTEXT DEFAULT (''),
  `description` LONGTEXT DEFAULT (''),
  `contact` LONGTEXT DEFAULT (''),
  `phone` LONGTEXT DEFAULT (''),
  `email` LONGTEXT DEFAULT (''),
  `notes` LONGTEXT DEFAULT (''),
  PRIMARY KEY (`id`),
  UNIQUE KEY `real_facilitators_idx0` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_contraindication_options` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `label` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `real_contraindication_options_idx0` (`label`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_closure_issues` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `enrollment_id` BIGINT NOT NULL,
  `event_id` BIGINT NOT NULL,
  `type` LONGTEXT NOT NULL,
  `status` LONGTEXT DEFAULT ('open'),
  `resolution` LONGTEXT DEFAULT (''),
  `reason` LONGTEXT DEFAULT (''),
  `created_at` LONGTEXT NOT NULL,
  `resolved_at` LONGTEXT,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`event_id`) REFERENCES `real_events` (`id`),
  FOREIGN KEY (`enrollment_id`) REFERENCES `real_enrollments` (`id`),
  UNIQUE KEY `real_closure_issues_idx0` (`enrollment_id`,`event_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_refunds` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `enrollment_id` BIGINT NOT NULL,
  `amount` BIGINT NOT NULL,
  `date` LONGTEXT NOT NULL,
  `method` LONGTEXT NOT NULL,
  `responsible` LONGTEXT NOT NULL,
  `reason` LONGTEXT NOT NULL,
  `actor_name` LONGTEXT NOT NULL,
  `actor_key` LONGTEXT NOT NULL,
  `event_id_at_refund` BIGINT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  CHECK(amount>0),
  FOREIGN KEY (`event_id_at_refund`) REFERENCES `real_events` (`id`),
  FOREIGN KEY (`enrollment_id`) REFERENCES `real_enrollments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_accounting_entries` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `type` LONGTEXT NOT NULL,
  `amount` BIGINT NOT NULL,
  `date` LONGTEXT NOT NULL,
  `method` LONGTEXT NOT NULL,
  `responsible` LONGTEXT NOT NULL,
  `description` LONGTEXT NOT NULL,
  `category` LONGTEXT DEFAULT ('Otro'),
  `event_id` BIGINT,
  `reference` LONGTEXT DEFAULT (''),
  `status` LONGTEXT DEFAULT ('active'),
  `actor_name` LONGTEXT NOT NULL,
  `actor_key` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  `updated_at` LONGTEXT,
  PRIMARY KEY (`id`),
  CHECK(type IN ('income','expense')),
  CHECK(amount>0),
  FOREIGN KEY (`event_id`) REFERENCES `real_events` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_accounting_revisions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `entry_id` BIGINT NOT NULL,
  `before_json` LONGTEXT NOT NULL,
  `after_json` LONGTEXT NOT NULL,
  `reason` LONGTEXT NOT NULL,
  `actor_name` LONGTEXT NOT NULL,
  `actor_key` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`entry_id`) REFERENCES `real_accounting_entries` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_monthly_statements` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `month` VARCHAR(255) NOT NULL,
  `version` BIGINT NOT NULL,
  `snapshot_json` LONGTEXT NOT NULL,
  `fingerprint` LONGTEXT NOT NULL,
  `opening` BIGINT NOT NULL,
  `income` BIGINT NOT NULL,
  `expense` BIGINT NOT NULL,
  `closing` BIGINT NOT NULL,
  `actor_name` LONGTEXT NOT NULL,
  `actor_key` LONGTEXT NOT NULL,
  `reason` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `real_monthly_statements_idx0` (`month`,`version`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_event_publications` (
  `event_id` BIGINT NOT NULL AUTO_INCREMENT,
  `published_at` LONGTEXT NOT NULL,
  `published_by` BIGINT NOT NULL,
  PRIMARY KEY (`event_id`),
  FOREIGN KEY (`event_id`) REFERENCES `real_events` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_registration_requests` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `event_id` BIGINT NOT NULL,
  `name` LONGTEXT NOT NULL,
  `phone` LONGTEXT NOT NULL DEFAULT (''),
  `email` LONGTEXT NOT NULL DEFAULT (''),
  `consent_at` LONGTEXT NOT NULL,
  `marketing_consent` BIGINT NOT NULL DEFAULT 0,
  `state` VARCHAR(255) NOT NULL DEFAULT ('pending'),
  `created_at` LONGTEXT NOT NULL,
  `reviewed_at` LONGTEXT,
  `reviewer_id` BIGINT,
  `client_id` BIGINT,
  `enrollment_id` BIGINT,
  `address_hash` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`event_id`) REFERENCES `real_events` (`id`),
  KEY `real_registration_requests_idx0` (`event_id`,`state`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_content_items` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `kind` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `draft_payload` LONGTEXT,
  `status` LONGTEXT NOT NULL DEFAULT ('draft'),
  `updated_at` LONGTEXT NOT NULL,
  `published_at` LONGTEXT,
  `updated_by` BIGINT,
  PRIMARY KEY (`id`),
  UNIQUE KEY `real_content_items_idx0` (`kind`,`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_editorial_meta` (
  `content_id` BIGINT NOT NULL AUTO_INCREMENT,
  `owner_id` BIGINT,
  `created_at` LONGTEXT,
  `imported_at` LONGTEXT,
  `revision` BIGINT NOT NULL DEFAULT 0,
  `review_state` LONGTEXT NOT NULL DEFAULT ('draft'),
  `review_note` LONGTEXT NOT NULL DEFAULT (''),
  `reviewed_by` BIGINT,
  `reviewed_at` LONGTEXT,
  PRIMARY KEY (`content_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_editorial_assignments` (
  `content_id` BIGINT NOT NULL,
  `user_id` BIGINT NOT NULL,
  PRIMARY KEY (`content_id`,`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_editorial_versions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `content_id` BIGINT NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `actor_id` BIGINT,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_music_profiles` (
  `id` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL,
  `name` LONGTEXT NOT NULL,
  `youtube` LONGTEXT NOT NULL DEFAULT (''),
  `spotify` LONGTEXT NOT NULL DEFAULT (''),
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `real_music_profiles_idx0` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `real_medita_moksha_waitlist` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(255) NOT NULL,
  `name` LONGTEXT DEFAULT (''),
  `country` LONGTEXT DEFAULT (''),
  `phone_country_code` LONGTEXT DEFAULT (''),
  `phone` LONGTEXT DEFAULT (''),
  `email_consent` BIGINT NOT NULL,
  `whatsapp_consent` BIGINT NOT NULL DEFAULT 0,
  `consent_timestamp` LONGTEXT NOT NULL,
  `whatsapp_consent_timestamp` LONGTEXT DEFAULT (''),
  `privacy_policy_version` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  `updated_at` LONGTEXT NOT NULL,
  `source` LONGTEXT NOT NULL,
  `referrer` LONGTEXT DEFAULT (''),
  `utm_source` LONGTEXT DEFAULT (''),
  `utm_medium` LONGTEXT DEFAULT (''),
  `utm_campaign` LONGTEXT DEFAULT (''),
  `utm_content` LONGTEXT DEFAULT (''),
  `utm_term` LONGTEXT DEFAULT (''),
  `registration_status` LONGTEXT NOT NULL DEFAULT ('email_registered'),
  `detail_token_hash` LONGTEXT DEFAULT (''),
  `detail_token_expires` LONGTEXT DEFAULT (''),
  `contact_tag` LONGTEXT NOT NULL DEFAULT ('medita-con-moksha'),
  PRIMARY KEY (`id`),
  UNIQUE KEY `real_medita_moksha_waitlist_idx0` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TRIGGER IF NOT EXISTS `real_statements_no_update` BEFORE UPDATE ON `real_monthly_statements` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Los extractos guardados se conservan. Crea una nueva version.';

CREATE TRIGGER IF NOT EXISTS `real_statements_no_delete` BEFORE DELETE ON `real_monthly_statements` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Los extractos guardados se conservan. Crea una nueva version.';

CREATE TABLE IF NOT EXISTS `demo_clients` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` LONGTEXT NOT NULL,
  `cedula` VARCHAR(255) DEFAULT (''),
  `phone` LONGTEXT DEFAULT (''),
  `email` VARCHAR(255) DEFAULT (''),
  `birth_date` LONGTEXT DEFAULT (''),
  `occupation` LONGTEXT DEFAULT (''),
  `first_contact_date` LONGTEXT DEFAULT (''),
  `interests` LONGTEXT DEFAULT (''),
  `observations` LONGTEXT DEFAULT (''),
  `created_at` LONGTEXT DEFAULT (CURRENT_TIMESTAMP),
  PRIMARY KEY (`id`),
  UNIQUE KEY `demo_clients_idx0` ((NULLIF(LOWER(email),''))),
  UNIQUE KEY `demo_clients_idx1` ((NULLIF(cedula,'')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_events` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `title` LONGTEXT NOT NULL,
  `category` LONGTEXT NOT NULL,
  `activity_type` LONGTEXT DEFAULT (''),
  `start_time` LONGTEXT NOT NULL,
  `end_time` LONGTEXT NOT NULL,
  `location` LONGTEXT DEFAULT (''),
  `address` LONGTEXT DEFAULT (''),
  `price` BIGINT DEFAULT 0,
  `reservation` BIGINT DEFAULT 0,
  `capacity` BIGINT NOT NULL,
  `status` LONGTEXT DEFAULT ('Confirmado'),
  `notes` LONGTEXT DEFAULT (''),
  `google_event_id` LONGTEXT,
  `legacy_post_id` BIGINT,
  `kind` LONGTEXT DEFAULT ('event'),
  `modality` LONGTEXT DEFAULT ('Presencial'),
  `description` LONGTEXT DEFAULT (''),
  `includes` LONGTEXT DEFAULT (''),
  `recommendations` LONGTEXT DEFAULT (''),
  `preparation` LONGTEXT DEFAULT (''),
  `bring` LONGTEXT DEFAULT (''),
  `activities_json` LONGTEXT DEFAULT ('[]'),
  `facilitators_json` LONGTEXT DEFAULT ('[]'),
  `contraindications_json` LONGTEXT DEFAULT ('[]'),
  `series_id` BIGINT,
  `sequence_no` BIGINT,
  `is_exception` BIGINT DEFAULT 0,
  `locked_at` LONGTEXT,
  PRIMARY KEY (`id`),
  CHECK(price>=0),
  CHECK(reservation>=0),
  CHECK(capacity>0),
  UNIQUE KEY `demo_events_idx0` (`series_id`,`sequence_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_tickets` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `client_id` BIGINT NOT NULL,
  `activity_type` LONGTEXT NOT NULL,
  `total_classes` BIGINT NOT NULL,
  `remaining_classes` BIGINT NOT NULL,
  `start_date` LONGTEXT NOT NULL,
  `expiry_date` LONGTEXT NOT NULL,
  `status` LONGTEXT DEFAULT ('active'),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`client_id`) REFERENCES `demo_clients` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_enrollments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `event_id` BIGINT NOT NULL,
  `client_id` BIGINT NOT NULL,
  `price` BIGINT NOT NULL,
  `attended` BIGINT DEFAULT 0,
  `attended_at` LONGTEXT,
  `notes` LONGTEXT DEFAULT (''),
  `contacted` BIGINT DEFAULT 0,
  `ticket_id` BIGINT,
  `base_price` BIGINT,
  `price_responsible` LONGTEXT DEFAULT (''),
  `price_reason` LONGTEXT DEFAULT (''),
  `status` LONGTEXT DEFAULT ('active'),
  `removed_at` LONGTEXT,
  `removed_reason` LONGTEXT DEFAULT (''),
  `attendance_status` LONGTEXT DEFAULT ('registered'),
  `settlement` LONGTEXT DEFAULT (''),
  PRIMARY KEY (`id`),
  CHECK(price>=0),
  FOREIGN KEY (`ticket_id`) REFERENCES `demo_tickets` (`id`),
  FOREIGN KEY (`client_id`) REFERENCES `demo_clients` (`id`),
  FOREIGN KEY (`event_id`) REFERENCES `demo_events` (`id`),
  UNIQUE KEY `demo_enrollments_idx0` (`event_id`,`client_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_payments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `enrollment_id` BIGINT NOT NULL,
  `amount` BIGINT NOT NULL,
  `date` LONGTEXT NOT NULL,
  `method` LONGTEXT NOT NULL,
  `note` LONGTEXT DEFAULT (''),
  `responsible` LONGTEXT DEFAULT (''),
  `recorded_by` LONGTEXT DEFAULT (''),
  `recorded_key` LONGTEXT DEFAULT (''),
  `updated_by` LONGTEXT DEFAULT (''),
  `updated_at` LONGTEXT,
  `event_id_at_payment` BIGINT,
  PRIMARY KEY (`id`),
  CHECK(amount>0),
  FOREIGN KEY (`enrollment_id`) REFERENCES `demo_enrollments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_participations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `client_id` BIGINT,
  `event_date` LONGTEXT,
  `activity_type` LONGTEXT,
  `event_name` LONGTEXT,
  `notes` LONGTEXT,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`client_id`) REFERENCES `demo_clients` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_reminders` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `client_id` BIGINT,
  `reminder_date` LONGTEXT NOT NULL,
  `message` LONGTEXT NOT NULL,
  `status` LONGTEXT DEFAULT ('pending'),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`client_id`) REFERENCES `demo_clients` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_settings` (
  `key` VARCHAR(255) NOT NULL,
  `value` LONGTEXT NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_legacy_archive` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `imported_at` LONGTEXT DEFAULT (CURRENT_TIMESTAMP),
  `payload` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_activity_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `actor_id` BIGINT,
  `actor_name` LONGTEXT NOT NULL,
  `actor_username` LONGTEXT NOT NULL,
  `action` LONGTEXT NOT NULL,
  `entity` LONGTEXT NOT NULL DEFAULT (''),
  `entity_id` LONGTEXT DEFAULT (''),
  `summary` LONGTEXT NOT NULL,
  `details` LONGTEXT NOT NULL DEFAULT ('{}'),
  `created_at` VARCHAR(255) NOT NULL,
  `actor_key` LONGTEXT NOT NULL DEFAULT (''),
  PRIMARY KEY (`id`),
  KEY `demo_activity_log_idx0` (`actor_id`),
  KEY `demo_activity_log_idx1` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_payment_revisions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `payment_id` BIGINT NOT NULL,
  `before_json` LONGTEXT NOT NULL,
  `after_json` LONGTEXT NOT NULL,
  `reason` LONGTEXT NOT NULL,
  `actor_name` LONGTEXT NOT NULL,
  `actor_key` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`payment_id`) REFERENCES `demo_payments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_enrollment_history` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `enrollment_id` BIGINT NOT NULL,
  `kind` LONGTEXT NOT NULL,
  `from_event_id` BIGINT,
  `to_event_id` BIGINT,
  `before_json` LONGTEXT NOT NULL,
  `after_json` LONGTEXT NOT NULL,
  `reason` LONGTEXT NOT NULL,
  `responsible` LONGTEXT DEFAULT (''),
  `actor_name` LONGTEXT NOT NULL,
  `actor_key` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`to_event_id`) REFERENCES `demo_events` (`id`),
  FOREIGN KEY (`from_event_id`) REFERENCES `demo_events` (`id`),
  FOREIGN KEY (`enrollment_id`) REFERENCES `demo_enrollments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_activity_catalog` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `kind` LONGTEXT NOT NULL,
  `label` VARCHAR(255) COLLATE utf8mb4_0900_as_ci NOT NULL,
  `color` LONGTEXT NOT NULL,
  `active` BIGINT NOT NULL DEFAULT 1,
  `aliases_json` LONGTEXT NOT NULL DEFAULT ('[]'),
  PRIMARY KEY (`id`),
  CHECK(kind IN ('category','technique')),
  UNIQUE KEY `demo_activity_catalog_idx0` (`label`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_session_series` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `title` LONGTEXT NOT NULL,
  `config_json` LONGTEXT NOT NULL,
  `active` BIGINT DEFAULT 1,
  `next_date` LONGTEXT NOT NULL,
  `next_sequence` BIGINT DEFAULT 0,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_event_templates` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` LONGTEXT NOT NULL,
  `kind` LONGTEXT NOT NULL,
  `config_json` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_facilitators` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `bio` LONGTEXT DEFAULT (''),
  `description` LONGTEXT DEFAULT (''),
  `contact` LONGTEXT DEFAULT (''),
  `phone` LONGTEXT DEFAULT (''),
  `email` LONGTEXT DEFAULT (''),
  `notes` LONGTEXT DEFAULT (''),
  PRIMARY KEY (`id`),
  UNIQUE KEY `demo_facilitators_idx0` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_contraindication_options` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `label` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `demo_contraindication_options_idx0` (`label`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_closure_issues` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `enrollment_id` BIGINT NOT NULL,
  `event_id` BIGINT NOT NULL,
  `type` LONGTEXT NOT NULL,
  `status` LONGTEXT DEFAULT ('open'),
  `resolution` LONGTEXT DEFAULT (''),
  `reason` LONGTEXT DEFAULT (''),
  `created_at` LONGTEXT NOT NULL,
  `resolved_at` LONGTEXT,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`event_id`) REFERENCES `demo_events` (`id`),
  FOREIGN KEY (`enrollment_id`) REFERENCES `demo_enrollments` (`id`),
  UNIQUE KEY `demo_closure_issues_idx0` (`enrollment_id`,`event_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_refunds` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `enrollment_id` BIGINT NOT NULL,
  `amount` BIGINT NOT NULL,
  `date` LONGTEXT NOT NULL,
  `method` LONGTEXT NOT NULL,
  `responsible` LONGTEXT NOT NULL,
  `reason` LONGTEXT NOT NULL,
  `actor_name` LONGTEXT NOT NULL,
  `actor_key` LONGTEXT NOT NULL,
  `event_id_at_refund` BIGINT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  CHECK(amount>0),
  FOREIGN KEY (`event_id_at_refund`) REFERENCES `demo_events` (`id`),
  FOREIGN KEY (`enrollment_id`) REFERENCES `demo_enrollments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_accounting_entries` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `type` LONGTEXT NOT NULL,
  `amount` BIGINT NOT NULL,
  `date` LONGTEXT NOT NULL,
  `method` LONGTEXT NOT NULL,
  `responsible` LONGTEXT NOT NULL,
  `description` LONGTEXT NOT NULL,
  `category` LONGTEXT DEFAULT ('Otro'),
  `event_id` BIGINT,
  `reference` LONGTEXT DEFAULT (''),
  `status` LONGTEXT DEFAULT ('active'),
  `actor_name` LONGTEXT NOT NULL,
  `actor_key` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  `updated_at` LONGTEXT,
  PRIMARY KEY (`id`),
  CHECK(type IN ('income','expense')),
  CHECK(amount>0),
  FOREIGN KEY (`event_id`) REFERENCES `demo_events` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_accounting_revisions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `entry_id` BIGINT NOT NULL,
  `before_json` LONGTEXT NOT NULL,
  `after_json` LONGTEXT NOT NULL,
  `reason` LONGTEXT NOT NULL,
  `actor_name` LONGTEXT NOT NULL,
  `actor_key` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`entry_id`) REFERENCES `demo_accounting_entries` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_monthly_statements` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `month` VARCHAR(255) NOT NULL,
  `version` BIGINT NOT NULL,
  `snapshot_json` LONGTEXT NOT NULL,
  `fingerprint` LONGTEXT NOT NULL,
  `opening` BIGINT NOT NULL,
  `income` BIGINT NOT NULL,
  `expense` BIGINT NOT NULL,
  `closing` BIGINT NOT NULL,
  `actor_name` LONGTEXT NOT NULL,
  `actor_key` LONGTEXT NOT NULL,
  `reason` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `demo_monthly_statements_idx0` (`month`,`version`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_event_publications` (
  `event_id` BIGINT NOT NULL AUTO_INCREMENT,
  `published_at` LONGTEXT NOT NULL,
  `published_by` BIGINT NOT NULL,
  PRIMARY KEY (`event_id`),
  FOREIGN KEY (`event_id`) REFERENCES `demo_events` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_registration_requests` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `event_id` BIGINT NOT NULL,
  `name` LONGTEXT NOT NULL,
  `phone` LONGTEXT NOT NULL DEFAULT (''),
  `email` LONGTEXT NOT NULL DEFAULT (''),
  `consent_at` LONGTEXT NOT NULL,
  `marketing_consent` BIGINT NOT NULL DEFAULT 0,
  `state` VARCHAR(255) NOT NULL DEFAULT ('pending'),
  `created_at` LONGTEXT NOT NULL,
  `reviewed_at` LONGTEXT,
  `reviewer_id` BIGINT,
  `client_id` BIGINT,
  `enrollment_id` BIGINT,
  `address_hash` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`event_id`) REFERENCES `demo_events` (`id`),
  KEY `demo_registration_requests_idx0` (`event_id`,`state`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_content_items` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `kind` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `draft_payload` LONGTEXT,
  `status` LONGTEXT NOT NULL DEFAULT ('draft'),
  `updated_at` LONGTEXT NOT NULL,
  `published_at` LONGTEXT,
  `updated_by` BIGINT,
  PRIMARY KEY (`id`),
  UNIQUE KEY `demo_content_items_idx0` (`kind`,`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_editorial_meta` (
  `content_id` BIGINT NOT NULL AUTO_INCREMENT,
  `owner_id` BIGINT,
  `created_at` LONGTEXT,
  `imported_at` LONGTEXT,
  `revision` BIGINT NOT NULL DEFAULT 0,
  `review_state` LONGTEXT NOT NULL DEFAULT ('draft'),
  `review_note` LONGTEXT NOT NULL DEFAULT (''),
  `reviewed_by` BIGINT,
  `reviewed_at` LONGTEXT,
  PRIMARY KEY (`content_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_editorial_assignments` (
  `content_id` BIGINT NOT NULL,
  `user_id` BIGINT NOT NULL,
  PRIMARY KEY (`content_id`,`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_editorial_versions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `content_id` BIGINT NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `actor_id` BIGINT,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_music_profiles` (
  `id` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL,
  `name` LONGTEXT NOT NULL,
  `youtube` LONGTEXT NOT NULL DEFAULT (''),
  `spotify` LONGTEXT NOT NULL DEFAULT (''),
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `demo_music_profiles_idx0` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `demo_medita_moksha_waitlist` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(255) NOT NULL,
  `name` LONGTEXT DEFAULT (''),
  `country` LONGTEXT DEFAULT (''),
  `phone_country_code` LONGTEXT DEFAULT (''),
  `phone` LONGTEXT DEFAULT (''),
  `email_consent` BIGINT NOT NULL,
  `whatsapp_consent` BIGINT NOT NULL DEFAULT 0,
  `consent_timestamp` LONGTEXT NOT NULL,
  `whatsapp_consent_timestamp` LONGTEXT DEFAULT (''),
  `privacy_policy_version` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  `updated_at` LONGTEXT NOT NULL,
  `source` LONGTEXT NOT NULL,
  `referrer` LONGTEXT DEFAULT (''),
  `utm_source` LONGTEXT DEFAULT (''),
  `utm_medium` LONGTEXT DEFAULT (''),
  `utm_campaign` LONGTEXT DEFAULT (''),
  `utm_content` LONGTEXT DEFAULT (''),
  `utm_term` LONGTEXT DEFAULT (''),
  `registration_status` LONGTEXT NOT NULL DEFAULT ('email_registered'),
  `detail_token_hash` LONGTEXT DEFAULT (''),
  `detail_token_expires` LONGTEXT DEFAULT (''),
  `contact_tag` LONGTEXT NOT NULL DEFAULT ('medita-con-moksha'),
  PRIMARY KEY (`id`),
  UNIQUE KEY `demo_medita_moksha_waitlist_idx0` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TRIGGER IF NOT EXISTS `demo_statements_no_update` BEFORE UPDATE ON `demo_monthly_statements` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Los extractos guardados se conservan. Crea una nueva version.';

CREATE TRIGGER IF NOT EXISTS `demo_statements_no_delete` BEFORE DELETE ON `demo_monthly_statements` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Los extractos guardados se conservan. Crea una nueva version.';

CREATE TABLE IF NOT EXISTS `access_users` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` LONGTEXT NOT NULL,
  `username` VARCHAR(255) COLLATE utf8mb4_0900_as_ci NOT NULL,
  `password_hash` LONGTEXT NOT NULL,
  `password_salt` LONGTEXT NOT NULL,
  `role` LONGTEXT NOT NULL,
  `active` BIGINT NOT NULL DEFAULT 1,
  `created_at` LONGTEXT NOT NULL,
  `audit_key` LONGTEXT NOT NULL DEFAULT (''),
  PRIMARY KEY (`id`),
  CHECK(role IN ('admin','operator')),
  UNIQUE KEY `access_users_idx0` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `access_sessions` (
  `token_hash` VARCHAR(255) NOT NULL,
  `user_id` BIGINT,
  `csrf` LONGTEXT NOT NULL,
  `created_at` BIGINT NOT NULL,
  `last_seen` BIGINT NOT NULL,
  `expires_at` BIGINT NOT NULL,
  PRIMARY KEY (`token_hash`),
  FOREIGN KEY (`user_id`) REFERENCES `access_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `access_login_attempts` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `username` LONGTEXT NOT NULL,
  `address` LONGTEXT NOT NULL,
  `created_at` BIGINT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `access_login_attempts_idx0` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `access_activity_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `actor_id` BIGINT,
  `actor_name` LONGTEXT NOT NULL,
  `actor_username` LONGTEXT NOT NULL,
  `action` LONGTEXT NOT NULL,
  `entity` LONGTEXT NOT NULL DEFAULT (''),
  `entity_id` LONGTEXT DEFAULT (''),
  `summary` LONGTEXT NOT NULL,
  `details` LONGTEXT NOT NULL DEFAULT ('{}'),
  `created_at` VARCHAR(255) NOT NULL,
  `actor_key` LONGTEXT NOT NULL DEFAULT (''),
  PRIMARY KEY (`id`),
  KEY `access_activity_log_idx0` (`actor_id`),
  KEY `access_activity_log_idx1` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `access_site_permissions` (
  `user_id` BIGINT NOT NULL,
  `scope` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`user_id`,`scope`),
  FOREIGN KEY (`user_id`) REFERENCES `access_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `access_site_only` (
  `user_id` BIGINT NOT NULL AUTO_INCREMENT,
  PRIMARY KEY (`user_id`),
  FOREIGN KEY (`user_id`) REFERENCES `access_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `access_site_sessions` (
  `token_hash` VARCHAR(255) NOT NULL,
  `user_id` BIGINT NOT NULL,
  `csrf` LONGTEXT NOT NULL,
  `created_at` BIGINT NOT NULL,
  `last_seen` BIGINT NOT NULL,
  `expires_at` BIGINT NOT NULL,
  `remembered` BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`token_hash`),
  FOREIGN KEY (`user_id`) REFERENCES `access_users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `google_meta` (
  `key` VARCHAR(255) NOT NULL,
  `value` LONGTEXT NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `google_links` (
  `calendar_id` VARCHAR(255) NOT NULL,
  `local_id` BIGINT NOT NULL,
  `generation` BIGINT DEFAULT 0,
  `remote_id` LONGTEXT NOT NULL,
  `hash` LONGTEXT DEFAULT (''),
  `state` LONGTEXT DEFAULT ('pending'),
  `last_sync` LONGTEXT DEFAULT (''),
  PRIMARY KEY (`calendar_id`,`local_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin;

CREATE TABLE IF NOT EXISTS `moksha_schema` (`version` BIGINT PRIMARY KEY, `installed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB;
