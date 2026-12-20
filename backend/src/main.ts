import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import helmet from 'helmet'
import { AppModule } from './app.module.js'
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  app.use(helmet())
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? true,
    credentials: true,
  })
  app.setGlobalPrefix('api/v1')
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  )
  app.useGlobalFilters(new HttpExceptionFilter())

  const swaggerConfig = new DocumentBuilder()
    .setTitle('SIGIM API')
    .setDescription(
      'API del Sistema Integral de Gestión de Incidencias Municipales · GAD Municipal Francisco de Orellana',
    )
    .setVersion('0.1.0')
    .addBearerAuth()
    .build()
  SwaggerModule.setup(
    'docs',
    app,
    SwaggerModule.createDocument(app, swaggerConfig),
  )

  const port = Number(process.env.PORT ?? 3000)
  await app.listen(port)
  console.log(`SIGIM API listening on http://localhost:${port}/api/v1`)
  console.log(`Swagger docs at http://localhost:${port}/docs`)
}

await bootstrap()
