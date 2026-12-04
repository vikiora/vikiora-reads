ALTER TABLE public.orders ADD COLUMN checkout_url text, ADD COLUMN payment_mode text NOT NULL DEFAULT 'sandbox';
CREATE UNIQUE INDEX orders_provider_ref_unique ON public.orders(provider,provider_ref) WHERE provider_ref IS NOT NULL;
CREATE UNIQUE INDEX orders_pending_unique ON public.orders(user_id,book_id,provider,payment_mode) WHERE status='pending';
CREATE TABLE public.payment_products (book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE, provider text NOT NULL, currency text NOT NULL, amount_minor bigint NOT NULL, provider_product_id text NOT NULL, PRIMARY KEY(book_id,provider,currency,amount_minor));
GRANT ALL ON public.payment_products TO service_role;
ALTER TABLE public.payment_products ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.complete_verified_order(_order_id uuid,_provider_ref text,_amount numeric,_currency text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.orders;
BEGIN
 SELECT * INTO o FROM public.orders WHERE id=_order_id FOR UPDATE;
 IF NOT FOUND OR o.provider_ref IS DISTINCT FROM _provider_ref OR o.amount IS DISTINCT FROM _amount OR o.currency IS DISTINCT FROM _currency THEN RETURN false; END IF;
 IF o.status='paid' THEN RETURN true; END IF;
 IF o.status<>'pending' THEN RETURN false; END IF;
 UPDATE public.orders SET status='paid',updated_at=now() WHERE id=o.id AND status='pending';
 INSERT INTO public.purchases(user_id,book_id,order_id) VALUES(o.user_id,o.book_id,o.id) ON CONFLICT(user_id,book_id) DO NOTHING;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.complete_verified_order(uuid,text,numeric,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_verified_order(uuid,text,numeric,text) TO service_role;