BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[users] (
    [id] INT NOT NULL IDENTITY(1,1),
    [email] NVARCHAR(255) NOT NULL,
    [password] NVARCHAR(255) NOT NULL,
    [firstName] NVARCHAR(100) NOT NULL,
    [lastName] NVARCHAR(100) NOT NULL,
    [role] NVARCHAR(20) NOT NULL CONSTRAINT [users_role_df] DEFAULT 'GUEST',
    [walletBalance] FLOAT(53) NOT NULL CONSTRAINT [users_walletBalance_df] DEFAULT 1000.00,
    [isVerified] BIT NOT NULL CONSTRAINT [users_isVerified_df] DEFAULT 0,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [users_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [users_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [users_email_key] UNIQUE NONCLUSTERED ([email])
);

-- CreateTable
CREATE TABLE [dbo].[cities] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(100) NOT NULL,
    [country] NVARCHAR(100) NOT NULL CONSTRAINT [cities_country_df] DEFAULT 'Polska',
    CONSTRAINT [cities_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [cities_name_key] UNIQUE NONCLUSTERED ([name])
);

-- CreateTable
CREATE TABLE [dbo].[hotels] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(200) NOT NULL,
    [description] NVARCHAR(2000) NOT NULL,
    [address] NVARCHAR(300) NOT NULL,
    [stars] INT NOT NULL,
    [status] NVARCHAR(20) NOT NULL CONSTRAINT [hotels_status_df] DEFAULT 'ACTIVE',
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [hotels_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    [cityId] INT NOT NULL,
    CONSTRAINT [hotels_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[amenities] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(100) NOT NULL,
    [icon] NVARCHAR(50),
    CONSTRAINT [amenities_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [amenities_name_key] UNIQUE NONCLUSTERED ([name])
);

-- CreateTable
CREATE TABLE [dbo].[hotel_amenities] (
    [hotelId] INT NOT NULL,
    [amenityId] INT NOT NULL,
    CONSTRAINT [hotel_amenities_pkey] PRIMARY KEY CLUSTERED ([hotelId],[amenityId])
);

-- CreateTable
CREATE TABLE [dbo].[hotel_photos] (
    [id] INT NOT NULL IDENTITY(1,1),
    [url] NVARCHAR(500) NOT NULL,
    [altText] NVARCHAR(200) NOT NULL,
    [orderNum] INT NOT NULL CONSTRAINT [hotel_photos_orderNum_df] DEFAULT 0,
    [hotelId] INT NOT NULL,
    CONSTRAINT [hotel_photos_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[rooms] (
    [id] INT NOT NULL IDENTITY(1,1),
    [type] NVARCHAR(20) NOT NULL,
    [description] NVARCHAR(500) NOT NULL,
    [pricePerNight] FLOAT(53) NOT NULL,
    [capacity] INT NOT NULL,
    [maxStay] INT NOT NULL CONSTRAINT [rooms_maxStay_df] DEFAULT 14,
    [roomNumber] NVARCHAR(10) NOT NULL,
    [hotelId] INT NOT NULL,
    CONSTRAINT [rooms_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[reservations] (
    [id] INT NOT NULL IDENTITY(1,1),
    [checkIn] DATE NOT NULL,
    [checkOut] DATE NOT NULL,
    [totalPrice] FLOAT(53) NOT NULL,
    [status] NVARCHAR(20) NOT NULL CONSTRAINT [reservations_status_df] DEFAULT 'PENDING',
    [reservationCode] NVARCHAR(20) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [reservations_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    [userId] INT NOT NULL,
    [roomId] INT NOT NULL,
    CONSTRAINT [reservations_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [reservations_reservationCode_key] UNIQUE NONCLUSTERED ([reservationCode])
);

-- AddForeignKey
ALTER TABLE [dbo].[hotels] ADD CONSTRAINT [hotels_cityId_fkey] FOREIGN KEY ([cityId]) REFERENCES [dbo].[cities]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[hotel_amenities] ADD CONSTRAINT [hotel_amenities_hotelId_fkey] FOREIGN KEY ([hotelId]) REFERENCES [dbo].[hotels]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[hotel_amenities] ADD CONSTRAINT [hotel_amenities_amenityId_fkey] FOREIGN KEY ([amenityId]) REFERENCES [dbo].[amenities]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[hotel_photos] ADD CONSTRAINT [hotel_photos_hotelId_fkey] FOREIGN KEY ([hotelId]) REFERENCES [dbo].[hotels]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[rooms] ADD CONSTRAINT [rooms_hotelId_fkey] FOREIGN KEY ([hotelId]) REFERENCES [dbo].[hotels]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[reservations] ADD CONSTRAINT [reservations_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[users]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[reservations] ADD CONSTRAINT [reservations_roomId_fkey] FOREIGN KEY ([roomId]) REFERENCES [dbo].[rooms]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
