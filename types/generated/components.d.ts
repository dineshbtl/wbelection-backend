import type { Schema, Struct } from '@strapi/strapi';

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
      'survey-photo.survey-photo': SurveyPhotoSurveyPhoto;
    }
  }
}
