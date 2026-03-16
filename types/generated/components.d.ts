import type { Schema, Struct } from '@strapi/strapi';

export interface SimSpeedSimSpeed extends Struct.ComponentSchema {
  collectionName: 'components_sim_speed_sim_speeds';
  info: {
    displayName: 'sim_speed';
  };
  attributes: {
    download_speed: Schema.Attribute.Decimal;
    latency: Schema.Attribute.Decimal;
    provider: Schema.Attribute.String;
    upload_speed: Schema.Attribute.Decimal;
  };
}

export interface SurveyPhotoSurveyPhoto extends Struct.ComponentSchema {
  collectionName: 'components_survey_photo_survey_photos';
  info: {
    displayName: 'Survey Photo';
  };
  attributes: {
    description: Schema.Attribute.String;
    image: Schema.Attribute.Media<'images' | 'files' | 'videos' | 'audios'>;
    title: Schema.Attribute.String;
  };
}

declare module '@strapi/strapi' {
  export module Public {
    export interface ComponentSchemas {
      'sim-speed.sim-speed': SimSpeedSimSpeed;
      'survey-photo.survey-photo': SurveyPhotoSurveyPhoto;
    }
  }
}
