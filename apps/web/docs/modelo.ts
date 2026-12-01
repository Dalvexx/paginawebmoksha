// Contrato de evolución. Tipos de diseño, no un backend de cuentas operativo.
export type ID = string;
export type ReviewStatus = 'pending' | 'verified' | 'rejected';
export type Role = 'global_admin' | 'organization_admin' | 'editor' | 'facilitator';
export interface PersonPrivate {id:ID;legalName:string|null;identification:string|null;credentialEvidence:PrivateCredential[];reviewStatus:ReviewStatus;}
export interface PrivateCredential {id:ID;personId:ID;name:string;storageKey:string;reviewStatus:ReviewStatus;verifiedBy:ID|null;}
export interface PublicProfile {id:ID;personId:ID;tenantId:ID;slug:string;name:string;photo:string|null;bio:string;facilitator:boolean;specialties:{techniqueId:ID;description:string}[];credentials:{name:string;verifiedAt:string}[];organizationIds:ID[];demo:boolean;}
export interface Organization {id:ID;slug:string;name:string;description:string;address:string|null;status:string;}
export interface Membership {id:ID;personId:ID;organizationId:ID;roles:Role[];status:'active'|'invited'|'revoked';}
export interface Technique {id:ID;name:string;slug:string;description:string;status:'activa'|'informativa'|'archivada';reviewCriteria:string;}
export interface Event {id:ID;slug:string;tenantId:ID;organizationId:ID;mainProfileId:ID;additionalProfileIds:ID[];techniqueId:ID;secondaryTechniqueIds:ID[];experienceId:ID;title:string;summary:string;startsAt:string|null;endsAt:string|null;timezone:string;modality:'presencial'|'virtual'|'hibrida';format:'sesion'|'taller'|'retiro'|'seminario'|'otro';location:string|null;priceCOP:number|null;priceType:'free'|'paid'|'pending';status:'programado'|'agotado'|'aplazado'|'cancelado'|'finalizado';published:boolean;demo:boolean;}
export interface Article {id:ID;tenantId:ID;authorProfileId:ID;slug:string;title:string;category:string;publishedAt:string|null;updatedAt:string;status:'draft'|'published';demo:boolean;}
export interface Course {id:ID;tenantId:ID;profileIds:ID[];title:string;slug:string;syllabus:string[];level:string|null;modality:string|null;status:'planned'|'draft'|'published'|'archived';}
export interface EventSubscriptionPrivate {id:ID;tenantId:ID;eventId:ID;accountId:ID|null;email:string;consentScope:'event_updates';consentVersion:string;consentedAt:string;status:'pending'|'confirmed'|'unsubscribed';confirmationTokenHash:string|null;unsubscribeTokenHash:string|null;createdAt:string;}
// Restricción futura UNIQUE(eventId, normalizedEmail). Renovar consentimiento por evento.
// La pertenencia múltiple usa Membership, nunca comparación de nombres públicos.
// NO serializar PersonPrivate, PrivateCredential o EventSubscriptionPrivate al navegador.
