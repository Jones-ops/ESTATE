exports.up = async function (knex) {
  await knex.schema.createTable('tenant_screening', (table) => {
    table.increments('id').primary();
    table.integer('tenant_id').references('id').inTable('tenants').onDelete('CASCADE').notNullable();
    table.string('id_number');
    table.string('id_type');
    table.string('id_front_url');
    table.string('id_back_url');
    table.boolean('id_verified').defaultTo(false);
    table.timestamp('id_verified_at');
    table.integer('id_verified_by').references('id').inTable('admins').onDelete('SET NULL');
    table.string('referee_name');
    table.string('referee_phone');
    table.string('referee_relationship');
    table.text('referee_feedback');
    table.timestamp('referee_contacted_at');
    table.string('employer_name');
    table.string('employer_phone');
    table.string('employment_status');
    table.decimal('risk_score', 5, 2);
    table.string('risk_level');
    table.string('screening_status').notNullable().defaultTo('pending');
    table.text('notes');
    table.integer('screened_by').references('id').inTable('admins').onDelete('SET NULL');
    table.timestamp('screened_at');
    table.timestamps(true, true);
  });

  await knex.schema.createTable('leases', (table) => {
    table.increments('id').primary();
    table.integer('tenant_id').references('id').inTable('tenants').onDelete('CASCADE').notNullable();
    table.integer('house_id').references('id').inTable('houses').onDelete('SET NULL');
    table.date('start_date').notNullable();
    table.date('end_date');
    table.boolean('is_active').defaultTo(true);
    table.decimal('monthly_rent', 12, 2);
    table.decimal('deposit_amount', 12, 2);
    table.boolean('deposit_paid').defaultTo(false);
    table.text('terms');
    table.boolean('signed_by_tenant').defaultTo(false);
    table.boolean('signed_by_landlord').defaultTo(false);
    table.timestamp('signed_at');
    table.timestamps(true, true);
  });

  await knex.schema.createTable('documents', (table) => {
    table.increments('id').primary();
    table.string('documentable_type').notNullable();
    table.integer('documentable_id');
    table.string('name').notNullable();
    table.string('file_type');
    table.string('file_path').notNullable();
    table.integer('file_size');
    table.text('description');
    table.integer('uploaded_by').references('id').inTable('admins').onDelete('SET NULL');
    table.timestamps(true, true);
  });

  await knex.schema.createTable('maintenance_requests', (table) => {
    table.increments('id').primary();
    table.integer('tenant_id').references('id').inTable('tenants').onDelete('CASCADE').notNullable();
    table.integer('house_id').references('id').inTable('houses').onDelete('SET NULL');
    table.string('title').notNullable();
    table.text('description').notNullable();
    table.string('priority').notNullable().defaultTo('medium');
    table.string('category');
    table.string('status').notNullable().defaultTo('pending');
    table.integer('assigned_to').references('id').inTable('admins').onDelete('SET NULL');
    table.timestamp('scheduled_at');
    table.timestamp('completed_at');
    table.decimal('cost', 10, 2);
    table.text('cost_description');
    table.text('notes');
    table.timestamps(true, true);
  });

  await knex.schema.createTable('maintenance_images', (table) => {
    table.increments('id').primary();
    table.integer('request_id').references('id').inTable('maintenance_requests').onDelete('CASCADE').notNullable();
    table.string('file_path').notNullable();
    table.string('caption');
    table.string('uploaded_by').notNullable();
  });
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('maintenance_images');
  await knex.schema.dropTableIfExists('maintenance_requests');
  await knex.schema.dropTableIfExists('documents');
  await knex.schema.dropTableIfExists('leases');
  await knex.schema.dropTableIfExists('tenant_screening');
};
