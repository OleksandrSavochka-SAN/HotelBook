BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[users] DROP CONSTRAINT [users_walletBalance_df];
ALTER TABLE [dbo].[users] ADD CONSTRAINT [users_walletBalance_df] DEFAULT 0 FOR [walletBalance];

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
