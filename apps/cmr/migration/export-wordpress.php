<?php
/**
 * Exportador de sólo lectura. Ejecutar en la raíz de WordPress con:
 * wp eval-file /ruta/export-wordpress.php > /ruta/privada/moksha-wordpress.json
 * No instalar como plugin ni publicar este archivo en una URL.
 */
if (!defined('ABSPATH') || !defined('WP_CLI') || !WP_CLI) {
    if (PHP_SAPI !== 'cli') { http_response_code(403); }
    exit("Ejecutar con WP-CLI, dentro de la instalación WordPress.\n");
}
global $wpdb;
$data = ['format' => 'moksha-wordpress-v1', 'exported_at' => gmdate('c'), 'timezone' => wp_timezone_string(), 'tables' => [], 'posts' => []];
foreach (['clients','events','event_attendees','tickets','participations','reminders'] as $name) {
    $table = $wpdb->prefix . 'crm_' . $name;
    $exists = $wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $wpdb->esc_like($table)));
    $data['tables'][$name] = $exists ? $wpdb->get_results("SELECT * FROM `{$table}`", ARRAY_A) : [];
}
$posts = get_posts(['post_type' => ['moksha_evento','evento_plantilla'], 'post_status' => ['publish','draft','pending','private','future','trash'], 'numberposts' => -1]);
foreach ($posts as $post) {
    $meta = [];
    foreach (get_post_meta($post->ID) as $key => $values) {
        $meta[$key] = count($values) === 1 ? maybe_unserialize($values[0]) : array_map('maybe_unserialize', $values);
    }
    $data['posts'][] = ['id' => $post->ID, 'type' => $post->post_type, 'status' => $post->post_status, 'title' => $post->post_title, 'content' => $post->post_content, 'meta' => $meta,
      'categories' => wp_get_post_terms($post->ID, 'evento_categoria', ['fields'=>'names']),
      'locations' => wp_get_post_terms($post->ID, 'evento_lugar', ['fields'=>'names'])];
}
// Sólo opciones no secretas. Las credenciales se configuran de nuevo al desplegar.
$data['message_templates'] = [];
foreach (['crm_pre_class_reminder_minutes','crm_daily_tasks_time','crm_capacity_threshold','crm_capacity_check_hours'] as $key) {
    $data['message_templates'][$key] = get_option($key, null);
}
echo wp_json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
