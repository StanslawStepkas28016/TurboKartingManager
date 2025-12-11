# TurboKartingManager

**TurboKartingManager** is a React Router based Shopify App used for managing Gokarts and Rides related data. It allows
an Employee to use a dashboard-like UI to:

- Add a gokart with its specific data.
- Change a specified gokart data.
- Search for specific gokart.
- See all gokarts and manage their statuses.
- Add a ride with a gokart assigned.
- Change specific ride data.
- Search for a specific ride.
- See all rides and manage their statuses.

This project was built as a part of a final project in the CMS course at PJATK.

## Available pages

All pages have been translated utilizing the `i18n` client library, available both in English and Polish, based on the
language set in the Shopify's dashboard preferences. Dates displayed in the **See all rides** page have been localized
using the `date-fns` client library.

- **Index**, allows viewing instructions on how to use the application.

![](assets/en/Index.png)

![](/assets/pl/Index.png)

- **Add a gokart**, allows adding a gokart and its related data.

![](assets/en/AddAGokart.png)

![](assets/pl/AddAGokart.png)

- **See all gokarts**, allows seeing all added gokarts, full text searching for gokarts based on their mechanical note
  and manage
  their data using a modal window, as well as changing their status and sorting by their statuses.

![](assets/en/SeeAllGokarts.png)

![](assets/pl/SeeAllGokarts.png)

- **Add a ride**, allows assigning a ride to an available gokart.

![](assets/en/AddARide.png)

![](assets/pl/AddARide.png)

- **See all rides**, allows seeing all added rides, full text searching for rides based on their employee note and
  manage
  their data using a modal window, as well as changing their status and sorting by their statuses.

![](assets/en/SeeAllRides.png)

![](assets/pl/SeeAllRides.png)

- **Client UI**, allows seeing all currently riding gokarts, it is a page within the Shopify Store, the client code is
  stored as a `.liquid` file which allows JS and HTML usage. The code is located here [client-ui](client-ui.html). It is
  also fully translated, using the Shopify's translation **Storefront locale files**, as well as localized using the
  `date-fns` for dates, served as a minified library under Shopify's CDN. The `SignalR` messages are being parsed using its minified CDN version, also hosted under Shopify's CDN. 

![](assets/en/WidgetNoGokarts.png)

![](assets/pl/WidgetNoGokarts.png)

![](assets/en/Widget1Gokart.png)

![](assets/pl/Widget1Gokart.png)

![](assets/en/Widget2Gokarts.png)

![](assets/pl/Widget2Gokarts.png)

![](assets/en/WidgetUpdate.png)

![](assets/pl/WidgetUpdate.png)

## Development

You can utilize the Shopify CLI in conjunction with Ngrok to work on the application using a **Shopify Dev Store**. For
this, do the
following steps:

1. Run the **TurboKartingApp** and use Ngrok to tunnel it, via `ngrok http://localhost:8080`, you will obtain a URL to
   for to the `.env` file.

2. Add your dev store url, within the `.env` file.

   ```dotenv
   GOKARTS_API_URL= # URL from Ngrok (from step 1. of this instruction).
   SHOPIFY_APP_URL= # App URL from URL from Shopify Partners Dashboard.
   SHOPIFY_API_KEY= # API Key from Shopify Partners Dashboard.
   SHOPIFY_API_SECRET= # App Secret from Shopify Partners Dashboard.
   SCOPES= # Scopes from Shopify Partners Dashboard.
   ```

3. Run the **TurboKartingManager**, using `npm run dev` or using the Shopify CLI `shopify run dev`. This will output a
   dev store URL, which will let you see the app and its changes when you developed it just like a traditional web app.

## Deployment

![](assets/arch.png)

To better understand the architecture a diagram has been prepared, to present how the system works.

The components are:

- TurboKartingManager, a Shopify App used for managing Gokarts and Rides related data.
- [TurboKartingApp](https://github.com/StanslawStepkas28016/TurboKartingApp), a RESTful Web API used for persisting
  Gokarts and Rides data and sending messages to the Client UI.
- PostgreSQL database, used for persisting Gokarts and Rides Related data.
- Nginx, web server used for routing requests to specific containers based on a provided subdomain (using example ports,
  they may differ based on your config)
  `api.turbokarting.co -> http://localhost:8080`, `shopify-app.turbokarting.co -> http://localhost:3000`.

In order to deploy the application you can build a docker image, using the `Dockerfile` provided in the root of the
project.

Before building it, ensure that you have created an `.env` file which contains the specified fields.

```dotenv
GOKARTS_API_URL= # Deployed TurboKartingApp URL.
SHOPIFY_APP_URL= # App URL from Shopify Partners Dashboard.
SHOPIFY_API_KEY= # API Key from Shopify Partners Dashboard.
SHOPIFY_API_SECRET= # App Secret from Shopify Partners Dashboard.
SCOPES= # Scopes from Shopify Partners Dashboard.
```

Also, ensure that the application_url param in the root directory `shopify.app.toml` file has an appropriate URL.

```toml
application_url = "https://..." # App URL from Shopify Partners Dashboard.
```

You will also have to build an image for
the [TurboKartingApp](https://github.com/StanslawStepkas28016/TurboKartingApp), using a provided `Dockerfile`.

A strategy utilized for this actual application was, using a `docker-compose` file for orchestration of all required
services. This file was ran on an **Azure** Virtual Private Server, utilizing Nginx as a web server.

```yml
services:
	postgres:
		container_name: 'postgres-db'
		image: 'postgres:14-alpine'
		ports:
			- '5432:5432'
		environment:
			POSTGRES_PASSWORD: 'postgres'
			POSTGRES_USER: 'postgres'
		volumes:
			- ./scripts/:/docker-entrypoint-initdb.d/ # Script for creating a Db and its user.
		healthcheck:
			test: 'pg_isready -U postgres -d turbo-karting-app-db'
			interval: 10s
			timeout: 3s
			retries: 3

	api-turbokarting:
		container_name: 'api-turbokarting'
		image: 'stanislawstepkas28016/turbo-karting-app:1.0'
		ports:
			- '8080:8080'
		# You need to provide your own values for the environment variables.
		environment:
			- "ASPNETCORE_ENVIRONMENT=Production"
			- "ConnectionStrings__DevDb=Host=postgres;Port=5432;Database=turbo-karting-app-db;User Id=turbo-karting-app-db-user;Password=hardPassword1234!"
			- "LuckyPennySoftwareSettings__LicenseKey="
			- "JwtSettings__Secret="
		depends_on:
			postgres:
				condition: service_healthy

	shopify-app-turbokarting:
		container_name: 'shopify-app-turbokarting'
		image: 'stanislawstepkas28016/turbo-karting-manager:1.0'
		ports:
			- '3000:3000'
```

In order to provide **SSL** compliancy, utilize the `letsencrypt` certificate authority.

```
# Install the letsencrypt tool.
sudo apt install certbot python3-certbot-nginx

# Provide a certificate for your specific subdomain.
sudo certbot --nginx -d api.turbokarting.co
sudo certbot --nginx -d shopify-app.turbokarting.co
```

Nginx configuration, resides under the `/etc/nginx/sites-available` directory.

```conf
# Binding for api.turbokarting.co.
server {
    listen 443 ssl;
    server_name api.turbokarting.co;

    location / {
        proxy_pass http://localhost:8080;
      	proxy_set_header Upgrade $http_upgrade;
      	proxy_set_header Connection $http_connection;
    }

    ssl_certificate /etc/letsencrypt/live/api.turbokarting.co/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.turbokarting.co/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;
}

# Redirecting to HTTPS when acessing HTTP for api.turbokarting.co.
server {
    listen 80;
    server_name api.turbokarting.co;

    if ($scheme != "https") {
        return 301 https://$host$request_uri;
    }
}

# Binding for shopify-app.turbokarting.co.
server {
    listen 443 ssl;
    server_name shopify-app.turbokarting.co;

    location / {
        proxy_pass http://localhost:3000;
      	proxy_set_header Upgrade $http_upgrade;
      	proxy_set_header Connection $http_connection;
    }

    ssl_certificate /etc/letsencrypt/live/shopify-app.turbokarting.co/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/shopify-app.turbokarting.co/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;
}

# Redirecting to HTTPS when acessing HTTP for shopify-app.turbokarting.co.
server {
    listen 80;
    server_name shopify-app.turbokarting.co;

    if ($scheme != "https") {
        return 301 https://$host$request_uri;
    }
}
```

## Additional information

The application has been generated using the **Shopify's CLI**, thus there is a lot of "trash", non-secret files within
the project.
I have tried removing them, however it caused errors within the application while using the CLI - that is the reason I
left them.
