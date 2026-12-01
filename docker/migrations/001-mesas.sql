BEGIN;

CREATE TABLE IF NOT EXISTS mesas (
    id     SERIAL PRIMARY KEY,
    numero INTEGER NOT NULL UNIQUE
);

INSERT INTO mesas (numero)
SELECT numero
FROM generate_series(1, 10) AS numero
ON CONFLICT (numero) DO NOTHING;

ALTER TABLE pedidos
ADD COLUMN IF NOT EXISTS mesa_id INTEGER;

UPDATE pedidos p
SET mesa_id = m.id
FROM mesas m
WHERE p.mesa_id IS NULL
  AND p.mesa ~ '^[0-9]+$'
  AND p.mesa::INTEGER = m.numero;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fk_pedidos_mesa'
    ) THEN
        ALTER TABLE pedidos
        ADD CONSTRAINT fk_pedidos_mesa
        FOREIGN KEY (mesa_id) REFERENCES mesas(id);
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_pedidos_mesa_id
ON pedidos(mesa_id);

GRANT SELECT ON TABLE mesas TO origen_app;

COMMIT;