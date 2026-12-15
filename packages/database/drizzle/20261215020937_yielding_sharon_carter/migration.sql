CREATE TYPE "friendship_status" AS ENUM('pending', 'accepted');--> statement-breakpoint
CREATE TABLE "friendships" (
	"user_a_id" integer,
	"user_b_id" integer,
	"requested_by_id" integer NOT NULL,
	"status" "friendship_status" DEFAULT 'pending'::"friendship_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"responded_at" timestamp with time zone,
	CONSTRAINT "friendships_pkey" PRIMARY KEY("user_a_id","user_b_id"),
	CONSTRAINT "friendship_ordered_pair" CHECK ("user_a_id" < "user_b_id"),
	CONSTRAINT "friendship_requester_in_pair" CHECK ("requested_by_id" IN ("user_a_id", "user_b_id"))
);
--> statement-breakpoint
CREATE INDEX "friendships_user_b_idx" ON "friendships" ("user_b_id");--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_user_a_id_users_id_fkey" FOREIGN KEY ("user_a_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_user_b_id_users_id_fkey" FOREIGN KEY ("user_b_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_requested_by_id_users_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE CASCADE;