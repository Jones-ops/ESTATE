exports.up = async function (knex) {
  await knex.raw('PRAGMA foreign_keys = ON');

  await knex.schema.createTable('admins', (table) => {
    table.increments('id').primary();
    table.string('name').notNullable();
    table.string('email').notNullable().unique();
    table.string('password_hash').notNullable();
    table.timestamps(true, true);
  });

  await knex.schema.createTable('houses', (table) => {
    table.increments('id').primary();
    table.string('label').notNullable().unique();
    table.string('status').notNullable().defaultTo('vacant');
    table.text('description');
    table.decimal('monthly_rent', 12, 2).notNullable().defaultTo(0);
    table.timestamps(true, true);
  });

  await knex.schema.createTable('tenants', (table) => {
    table.increments('id').primary();
    table.string('name').notNullable();
    table.string('phone').notNullable();
    table.string('email');
    table.integer('house_id').references('id').inTable('houses').onDelete('SET NULL');
    table.string('pin_hash').notNullable();
    table.boolean('is_active').notNullable().defaultTo(true);
    table.timestamp('moved_in_at').defaultTo(knex.fn.now());
    table.timestamp('moved_out_at');
    table.timestamps(true, true);
  });

  await knex.schema.createTable('refresh_tokens', (table) => {
    table.increments('id').primary();
    table.string('token').notNullable().unique();
    table.integer('user_id').notNullable();
    table.string('role').notNullable();
    table.timestamp('expires_at').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('invoices', (table) => {
    table.increments('id').primary();
    table.integer('tenant_id').references('id').inTable('tenants').onDelete('CASCADE');
    table.integer('house_id').references('id').inTable('houses').onDelete('SET NULL');
    table.decimal('amount', 12, 2).notNullable();
    table.date('due_date').notNullable();
    table.string('description');
    table.string('status').notNullable().defaultTo('pending');
    table.timestamps(true, true);
  });

  await knex.schema.createTable('payments', (table) => {
    table.increments('id').primary();
    table.integer('tenant_id').references('id').inTable('tenants').onDelete('CASCADE');
    table.integer('house_id').references('id').inTable('houses').onDelete('SET NULL');
    table.integer('invoice_id').references('id').inTable('invoices').onDelete('SET NULL');
    table.decimal('amount', 12, 2).notNullable();
    table.string('mpesa_transaction_id');
    table.string('mpesa_receipt');
    table.string('phone').notNullable();
    table.string('status').notNullable().defaultTo('pending');
    table.string('receipt_url');
    table.timestamp('paid_at');
    table.timestamps(true, true);
  });

  await knex.schema.createTable('announcements', (table) => {
    table.increments('id').primary();
    table.integer('admin_id').references('id').inTable('admins').onDelete('SET NULL');
    table.integer('tenant_id').references('id').inTable('tenants').onDelete('CASCADE').nullable();
    table.string('title').notNullable();
    table.text('message').notNullable();
    table.timestamp('sent_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('security_logs', (table) => {
    table.increments('id').primary();
    table.string('event_type').notNullable();
    table.integer('user_id');
    table.string('role');
    table.string('ip_address');
    table.text('details');
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('security_logs');
  await knex.schema.dropTableIfExists('announcements');
  await knex.schema.dropTableIfExists('payments');
  await knex.schema.dropTableIfExists('invoices');
  await knex.schema.dropTableIfExists('refresh_tokens');
  await knex.schema.dropTableIfExists('tenants');
  await knex.schema.dropTableIfExists('houses');
  await knex.schema.dropTableIfExists('admins');
};
