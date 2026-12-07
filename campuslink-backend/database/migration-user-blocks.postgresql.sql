BEGIN;

CREATE TABLE IF NOT EXISTS user_blocks (
    id            BIGSERIAL PRIMARY KEY,
    bloqueur_id   BIGINT NOT NULL REFERENCES users(legacy_id) ON DELETE CASCADE,
    bloque_id     BIGINT NOT NULL REFERENCES users(legacy_id) ON DELETE CASCADE,
    date_blocage  TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT uk_block_bloqueur_cible UNIQUE (bloqueur_id, bloque_id)
);

CREATE INDEX IF NOT EXISTS idx_block_bloqueur ON user_blocks(bloqueur_id);
CREATE INDEX IF NOT EXISTS idx_block_bloque ON user_blocks(bloque_id);

COMMIT;
